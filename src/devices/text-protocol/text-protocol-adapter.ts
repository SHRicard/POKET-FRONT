import { parseRecordedAt } from '../../sync/filename';
import { DeviceProtocolError, isDeviceProtocolError, type DeviceProtocolErrorCode } from '../errors';
import type { FileStore } from '../file-store';
import {
  NO_CAPABILITIES,
  type Capabilities,
  type DeviceEvent,
  type DeviceFile,
  type DeviceInfo,
  type DeviceStatus,
  type RecState,
  type RecorderAdapter,
} from '../types';
import { encodeCommand, matchesAnyPattern, type DecodedLine } from './codec';
import {
  POCKET_DIALECT,
  formatDeviceTime,
  type CommandKey,
  type CommandSpec,
  type FileFrameField,
  type TextDialect,
} from './dialect';
import { ExchangeQueue } from './exchange-queue';
import type { FileTransfer, FileTransferFactory } from './file-transfer';
import { hasBinaryChannel, type LineTransport } from './line-transport';
import { devicePathInDialect } from './paths';

export interface TextProtocolAdapterOptions {
  /** Device kind reported to the backend (`pocket`, `generic_ble`...). */
  kind: string;
  transport: LineTransport;
  fileStore: FileStore;
  /** Display name used until the user renames the device. */
  name: string;
  model?: string;
  dialect?: TextDialect;
  /** How file contents are pulled. Without it the adapter cannot download. */
  fileTransfer?: FileTransferFactory;
  /** Overrides for the capabilities derived from the options. */
  capabilities?: Partial<Capabilities>;
  /** Used as `hardwareId` when the firmware does not answer the MAC command. */
  fallbackHardwareId?: string;
  /** Sent with the session handshake (`APP&SK&<key>`) before any other command. */
  sessionKey?: string;
  /** Send the phone time to the device right after connecting (default: true). */
  syncClockOnConnect?: boolean;
  commandTimeoutMs?: number;
  now?: () => Date;
}

/**
 * Errors that mean "this firmware cannot answer that question", as opposed to "the link is
 * broken". Optional queries (battery, firmware version...) degrade gracefully on these.
 */
const TOLERATED_QUERY_ERRORS: ReadonlySet<DeviceProtocolErrorCode> = new Set([
  'device_error',
  'unknown_command',
  'device_timeout',
  'timeout',
  'malformed_response',
]);

const MAX_BATTERY_PCT = 100;
const DECIMAL_DIGITS = /^\d+$/;

function parseCount(text: string | undefined): number | undefined {
  if (text === undefined || !DECIMAL_DIGITS.test(text.trim())) return undefined;
  return Number(text.trim());
}

/**
 * `RecorderAdapter` for any recorder speaking the `APP&`/`MCU&` text protocol over a
 * `LineTransport`. All wire details come from the `TextDialect`.
 */
export class TextProtocolAdapter implements RecorderAdapter {
  readonly kind: string;
  private readonly dialect: TextDialect;
  private readonly transport: LineTransport;
  private readonly queue: ExchangeQueue;
  private readonly fileTransfer: FileTransfer | null;
  private readonly listeners = new Set<(event: DeviceEvent) => void>();
  private readonly now: () => Date;
  private info: DeviceInfo | null = null;
  private lastRecState: RecState = 'unknown';
  private unsubscribeClose: (() => void) | null = null;

  constructor(private readonly options: TextProtocolAdapterOptions) {
    this.kind = options.kind;
    this.dialect = options.dialect ?? POCKET_DIALECT;
    this.transport = options.transport;
    this.now = options.now ?? (() => new Date());
    this.queue = new ExchangeQueue(this.transport, this.dialect, {
      defaultTimeoutMs: options.commandTimeoutMs,
      onUnsolicited: (line) => this.handleUnsolicited(line),
    });
    this.fileTransfer = options.fileTransfer
      ? options.fileTransfer({
          dialect: this.dialect,
          exchange: (request) => this.queue.exchange(request),
          keepAlive: () => this.queue.keepAlive(),
          binary: hasBinaryChannel(this.transport) ? this.transport : undefined,
        })
      : null;
  }

  capabilities(): Capabilities {
    return {
      ...NO_CAPABILITIES,
      battery: true,
      storageInfo: true,
      recordControl: true,
      pauseResume: true,
      listFiles: true,
      download: this.fileTransfer !== null,
      delete: true,
      setTime: true,
      liveAudio: hasBinaryChannel(this.transport),
      rawCommands: true,
      ...this.options.capabilities,
    };
  }

  async connect(): Promise<DeviceInfo> {
    if (this.info) return this.info;
    await this.transport.open();
    this.queue.attach();
    this.unsubscribeClose = this.transport.onClose?.((reason) => this.handleLinkLost(reason)) ?? null;
    try {
      if (this.options.sessionKey) await this.authenticate(this.options.sessionKey);
      this.info = await this.readDeviceInfo();
      if (this.options.syncClockOnConnect ?? true) {
        await this.tolerate(() => this.setTime(this.now()));
      }
      return this.info;
    } catch (error) {
      await this.disconnect();
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    this.unsubscribeClose?.();
    this.unsubscribeClose = null;
    this.queue.detach();
    this.info = null;
    await this.transport.close();
  }

  async status(): Promise<DeviceStatus> {
    const battery = await this.tolerate(() => this.readBattery());
    const recording = (await this.tolerate(() => this.readRecState())) ?? 'unknown';
    if (recording !== 'unknown') this.trackRecState(recording);
    const space = await this.tolerate(() => this.readSpace());
    return { ...battery, recording, ...space };
  }

  async listFolders(): Promise<string[]> {
    const spec = this.dialect.commands.listDirs;
    const lines = await this.run('listDirs');
    return this.listItems(spec, lines, this.dialect.formats.folderListSeparator);
  }

  async listFiles(folder: string): Promise<DeviceFile[]> {
    const spec = this.dialect.commands.listFiles;
    const lines = await this.run('listFiles', [folder]);
    const { fileFrameFields } = this.dialect.formats;
    if (fileFrameFields) {
      return lines
        .filter((line) => !matchesAnyPattern(this.dialect, line, spec.terminators))
        .map((line) => this.parseFileFrame(folder, line, fileFrameFields));
    }
    return this.listItems(spec, lines, this.dialect.formats.fileListSeparator).map((item) =>
      this.parseFileEntry(folder, item),
    );
  }

  async download(file: DeviceFile, onProgress?: (p: number) => void): Promise<string> {
    if (!this.fileTransfer) {
      throw new DeviceProtocolError('unsupported', 'This adapter has no file transfer strategy');
    }
    const info = this.requireInfo();
    const bytes = await this.fileTransfer.download(file, onProgress);
    return this.options.fileStore.write([info.hardwareId, file.folder, file.name], bytes);
  }

  async delete(file: DeviceFile): Promise<void> {
    await this.run('delete', [devicePathInDialect(this.dialect, file)]);
  }

  async startRecording(): Promise<void> {
    await this.run('recordStart');
    this.trackRecState('recording');
  }

  async stopRecording(): Promise<void> {
    await this.run('recordStop');
    this.trackRecState('idle');
  }

  async pause(): Promise<void> {
    await this.run('pause');
    this.trackRecState('paused');
  }

  async resume(): Promise<void> {
    await this.run('resume');
    this.trackRecState('recording');
  }

  async setTime(date: Date): Promise<void> {
    await this.run('setTime', [formatDeviceTime(date, this.dialect.formats.time)]);
  }

  async liveAudio(onFrame: (chunk: Uint8Array) => void): Promise<() => void> {
    if (!hasBinaryChannel(this.transport)) {
      throw new DeviceProtocolError('unsupported', 'This transport has no live audio channel');
    }
    return this.transport.onBinary(onFrame);
  }

  /** Sends an arbitrary line (e.g. `APP&WIFIS`) and resolves with the first matching frame. */
  async raw(line: string): Promise<string> {
    const [answer] = await this.queue.exchange({ line, responses: this.responsesForRawLine(line) });
    return answer.raw;
  }

  onEvent(cb: (event: DeviceEvent) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  // ---------------------------------------------------------------- commands

  private run(key: CommandKey, args: readonly string[] = []): Promise<DecodedLine[]> {
    const spec = this.dialect.commands[key];
    return this.queue.exchange({
      line: encodeCommand(this.dialect, spec.request, args),
      responses: spec.responses,
      terminators: spec.terminators,
      multiLine: spec.multiLine,
      timeoutMs: spec.timeoutMs,
      idleCompleteMs: spec.multiLine ? this.dialect.listIdleCompleteMs : undefined,
    });
  }

  /** Runs an optional query: "the firmware cannot answer" becomes `undefined`. */
  private async tolerate<T>(query: () => Promise<T>): Promise<T | undefined> {
    try {
      return await query();
    } catch (error) {
      if (isDeviceProtocolError(error) && TOLERATED_QUERY_ERRORS.has(error.code)) return undefined;
      throw error;
    }
  }

  /** The firmware ignores every command until the session handshake is accepted. */
  private async authenticate(key: string): Promise<void> {
    const failed = (response?: string) =>
      new DeviceProtocolError('auth_failed', 'The device rejected the session key', { response });
    let line: DecodedLine | undefined;
    try {
      [line] = await this.run('sessionKey', [key]);
    } catch (error) {
      if (isDeviceProtocolError(error) && error.code === 'device_error') throw failed(error.response);
      throw error;
    }
    if (line?.args[0] !== this.dialect.tokens.ok) throw failed(line?.raw);
  }

  private async readDeviceInfo(): Promise<DeviceInfo> {
    const mac = await this.tolerate(() => this.readSingleValue('mac'));
    const hardwareId = mac ?? this.options.fallbackHardwareId;
    if (!hardwareId) {
      throw new DeviceProtocolError(
        'malformed_response',
        'The device did not report a hardware id and no fallback id was provided',
      );
    }
    const firmwareVersion = await this.tolerate(() => this.readSingleValue('firmware'));
    return { hardwareId, name: this.options.name, model: this.options.model, firmwareVersion };
  }

  private async readSingleValue(key: CommandKey): Promise<string> {
    const [line] = await this.run(key);
    const value = line.args.join(this.dialect.separator).trim();
    if (!value) throw this.malformed(line, 'empty value');
    return value;
  }

  private async readBattery(): Promise<Pick<DeviceStatus, 'batteryPct' | 'charging'>> {
    const [line] = await this.run('battery');
    const batteryPct = parseCount(line.args[0]);
    if (batteryPct === undefined || batteryPct > MAX_BATTERY_PCT) {
      throw this.malformed(line, 'battery percentage expected');
    }
    const chargingField = line.args[1];
    const charging =
      chargingField === undefined ? undefined : chargingField === this.dialect.formats.chargingValue;
    return { batteryPct, charging };
  }

  private async readRecState(): Promise<RecState> {
    const [line] = await this.run('recordState');
    return this.recStateOf(line);
  }

  private recStateOf(line: DecodedLine): RecState {
    return this.dialect.formats.recStateCodes[line.args[0] ?? ''] ?? 'unknown';
  }

  private async readSpace(): Promise<Pick<DeviceStatus, 'freeBytes' | 'totalBytes'>> {
    const [line] = await this.run('space');
    const { spaceFields, spaceUnitBytes } = this.dialect.formats;
    const values: Partial<Record<(typeof spaceFields)[number], number>> = {};
    spaceFields.forEach((field, index) => {
      const units = parseCount(line.args[index]);
      if (units === undefined) throw this.malformed(line, `numeric "${field}" expected`);
      values[field] = units * spaceUnitBytes;
    });
    const totalBytes = values.total;
    const freeBytes =
      values.free ??
      (totalBytes !== undefined && values.used !== undefined ? totalBytes - values.used : undefined);
    return { freeBytes, totalBytes };
  }

  private listItems(spec: CommandSpec, lines: DecodedLine[], itemSeparator: string): string[] {
    const endToken = this.dialect.tokens.end;
    return lines
      .filter((line) => !matchesAnyPattern(this.dialect, line, spec.terminators))
      .flatMap((line) => line.args)
      .flatMap((arg) => arg.split(itemSeparator))
      .map((item) => item.trim())
      .filter((item) => item !== '' && item !== endToken);
  }

  private parseFileEntry(folder: string, entry: string): DeviceFile {
    const [name, sizeText] = entry.split(this.dialect.formats.fileFieldSeparator);
    const sizeBytes = sizeText === undefined ? 0 : parseCount(sizeText);
    if (!name || sizeBytes === undefined) {
      throw new DeviceProtocolError('malformed_response', `Unreadable file entry "${entry}"`, {
        response: entry,
      });
    }
    return { folder, name, sizeBytes, recordedAt: parseRecordedAt(name) ?? undefined };
  }

  private parseFileFrame(
    folder: string,
    line: DecodedLine,
    fields: readonly FileFrameField[],
  ): DeviceFile {
    const value = (field: FileFrameField) => {
      const index = fields.indexOf(field);
      return index < 0 ? undefined : line.args[index]?.trim();
    };
    const name = value('name');
    const sizeText = value('sizeBytes');
    const durationText = value('durationSec');
    const sizeBytes = sizeText === undefined ? 0 : parseCount(sizeText);
    const durationSec = durationText === undefined ? undefined : parseCount(durationText);
    if (!name || sizeBytes === undefined || (durationText !== undefined && durationSec === undefined)) {
      throw this.malformed(line, 'file entry expected');
    }
    return {
      folder: value('folder') || folder,
      name,
      sizeBytes,
      durationSec,
      recordedAt: parseRecordedAt(name) ?? undefined,
    };
  }

  private responsesForRawLine(line: string): string[] {
    const name = line.split(this.dialect.separator)[1] ?? '';
    const known = Object.values(this.dialect.commands).find((spec) => spec.request === name);
    return known ? known.responses : [name];
  }

  private malformed(line: DecodedLine, reason: string): DeviceProtocolError {
    return new DeviceProtocolError(
      'malformed_response',
      `Unexpected answer "${line.raw}" (${reason})`,
      { response: line.raw },
    );
  }

  private requireInfo(): DeviceInfo {
    if (!this.info) throw new DeviceProtocolError('not_connected', 'Device not connected');
    return this.info;
  }

  // ------------------------------------------------------------------ events

  private handleUnsolicited(line: DecodedLine): void {
    const { commands } = this.dialect;
    const isAnswerOf = (key: CommandKey) =>
      !line.isError && matchesAnyPattern(this.dialect, line, commands[key].responses);

    if (isAnswerOf('recordState')) {
      this.trackRecState(this.recStateOf(line));
    } else if (isAnswerOf('recordStop')) {
      this.trackRecState('idle');
    } else if (isAnswerOf('recordStart') || isAnswerOf('resume')) {
      this.trackRecState('recording');
    } else if (isAnswerOf('pause')) {
      this.trackRecState('paused');
    } else if (isAnswerOf('battery') && parseCount(line.args[0]) !== undefined) {
      this.emit({ type: 'battery', batteryPct: Number(line.args[0]) });
    } else {
      this.emit({ type: 'raw', line: line.raw });
    }
  }

  /**
   * Single place where recording state changes are observed (own commands, polled status and
   * frames pushed by the device), so listeners see each transition exactly once.
   */
  private trackRecState(state: RecState): void {
    const previous = this.lastRecState;
    if (state === previous) return;
    this.lastRecState = state;
    this.emit({ type: 'recording_state', state });
    const wasCapturing = previous === 'recording' || previous === 'paused';
    if (wasCapturing && state === 'idle') this.emit({ type: 'recording_finished' });
  }

  private handleLinkLost(reason?: Error): void {
    this.queue.detach(reason);
    this.info = null;
    this.lastRecState = 'unknown';
    this.emit({ type: 'disconnected' });
  }

  private emit(event: DeviceEvent): void {
    for (const listener of [...this.listeners]) listener(event);
  }
}
