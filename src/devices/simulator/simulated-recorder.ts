import { DeviceProtocolError } from '../errors';
import {
  POCKET_DIALECT,
  formatDeviceTime,
  type CommandKey,
  type TextDialect,
} from '../text-protocol/dialect';
import type { FileTransferFactory } from '../text-protocol/file-transfer';
import type { BinaryNotifySource, LineTransport } from '../text-protocol/line-transport';
import type { DeviceFile, RecState } from '../types';
import {
  SIMULATOR_BATTERY_PCT,
  SIMULATOR_FIRMWARE_VERSION,
  SIMULATOR_HARDWARE_ID,
  SIMULATOR_NEW_RECORDING_BYTES,
  SIMULATOR_TOTAL_BYTES,
  createDefaultSimulatedFiles,
  fakeMp3Bytes,
  type SimulatedFile,
} from './fixtures';

export interface SimulatedRecorderOptions {
  dialect?: TextDialect;
  files?: SimulatedFile[];
  hardwareId?: string;
  firmwareVersion?: string;
  batteryPct?: number;
  totalBytes?: number;
  /** Artificial latency per answer. `0` (default) answers on the next microtask. */
  responseDelayMs?: number;
  /** Files announced per `LIST` frame, to exercise multi-frame lists. */
  filesPerListFrame?: number;
  /** Bytes per binary notification during a `SYNC` transfer. */
  binaryChunkBytes?: number;
  now?: () => Date;
}

const DEFAULT_FILES_PER_LIST_FRAME = 2;
const DEFAULT_BINARY_CHUNK_BYTES = 244;
const NOT_CHARGING = '0';
const FOLDER_TIME_PATTERN = 'YYYY-MM-DD';
const FILE_TIME_PATTERN = 'YYYYMMDDhhmmss';
const NEW_RECORDING_EXTENSION = '.mp3';
const DIRECT_TRANSFER_PROGRESS_STEPS = 4;

type Reply = { kind: 'line'; text: string } | { kind: 'binary'; bytes: Uint8Array };
type Handler = (args: string[]) => Reply[];

/**
 * In-memory firmware speaking the text protocol. It is a `LineTransport`, so the very same
 * `TextProtocolAdapter` used for real hardware runs against it (tests and the app's demo mode).
 */
export class SimulatedRecorder implements LineTransport, BinaryNotifySource {
  private readonly dialect: TextDialect;
  private readonly files = new Map<string, SimulatedFile>();
  private readonly lineListeners = new Set<(line: string) => void>();
  private readonly binaryListeners = new Set<(chunk: Uint8Array) => void>();
  private readonly handlers: Map<string, { key: CommandKey; handle: Handler }>;
  private readonly failNext = new Set<CommandKey>();
  private readonly now: () => Date;
  private isOpen = false;
  private recState: RecState = 'idle';
  private batteryPct: number;
  private outbox: Promise<void> = Promise.resolve();
  /** Last value received through the set-time command (exposed for tests). */
  lastTimeArgument: string | null = null;

  constructor(private readonly options: SimulatedRecorderOptions = {}) {
    this.dialect = options.dialect ?? POCKET_DIALECT;
    this.now = options.now ?? (() => new Date());
    this.batteryPct = options.batteryPct ?? SIMULATOR_BATTERY_PCT;
    for (const file of options.files ?? createDefaultSimulatedFiles()) this.addFile(file);
    this.handlers = this.buildHandlers();
  }

  // ------------------------------------------------------------ LineTransport

  async open(): Promise<void> {
    this.isOpen = true;
  }

  async close(): Promise<void> {
    this.isOpen = false;
  }

  async send(line: string): Promise<void> {
    if (!this.isOpen) throw new Error('Simulated recorder is not connected');
    const replies = this.handle(line);
    this.outbox = this.outbox.then(() => this.deliver(replies));
  }

  onLine(cb: (line: string) => void): () => void {
    this.lineListeners.add(cb);
    return () => {
      this.lineListeners.delete(cb);
    };
  }

  async onBinary(cb: (chunk: Uint8Array) => void): Promise<() => void> {
    this.binaryListeners.add(cb);
    return () => {
      this.binaryListeners.delete(cb);
    };
  }

  // ------------------------------------------------- test / demo-mode helpers

  listDeviceFiles(): DeviceFile[] {
    return [...this.files.values()].map(({ folder, name, bytes }) => ({
      folder,
      name,
      sizeBytes: bytes.length,
    }));
  }

  readFile(file: Pick<DeviceFile, 'folder' | 'name'>): Uint8Array | undefined {
    return this.files.get(this.pathOf(file.folder, file.name))?.bytes;
  }

  addFile(file: SimulatedFile): void {
    this.files.set(this.pathOf(file.folder, file.name), file);
  }

  get recordingState(): RecState {
    return this.recState;
  }

  setBattery(pct: number): void {
    this.batteryPct = pct;
  }

  /** The next time `command` is received the firmware answers with an `ERR` frame. */
  failNextCommand(command: CommandKey): void {
    this.failNext.add(command);
  }

  /** Simulates the physical record button: toggles recording and pushes the new state. */
  pressRecordButton(): void {
    if (this.recState === 'idle') this.recState = 'recording';
    else this.finishRecording();
    this.pushLine(this.frame(this.tagOf('recordState'), [this.recStateCode()]));
  }

  /** Emits an unsolicited frame as if the device had sent it. */
  pushLine(line: string): void {
    this.outbox = this.outbox.then(() => this.deliver([{ kind: 'line', text: line }]));
  }

  // --------------------------------------------------------------- internals

  private pathOf(folder: string, name: string): string {
    return `${folder}${this.dialect.formats.pathSeparator}${name}`;
  }

  private frame(tag: string, args: readonly string[] = []): string {
    return [this.dialect.devicePrefix, tag, ...args].join(this.dialect.separator);
  }

  private tagOf(key: CommandKey): string {
    return this.dialect.commands[key].responses[0];
  }

  private line(key: CommandKey, args: readonly string[] = []): Reply {
    return { kind: 'line', text: this.frame(this.tagOf(key), args) };
  }

  private error(key: CommandKey): Reply {
    return this.line(key, [this.dialect.tokens.error]);
  }

  private handle(rawLine: string): Reply[] {
    const { separator, appPrefix, terminator, tokens } = this.dialect;
    const line = terminator && rawLine.endsWith(terminator) ? rawLine.slice(0, -terminator.length) : rawLine;
    const [prefix, name, ...args] = line.trim().split(separator);
    const handler = prefix === appPrefix ? this.handlers.get(name ?? '') : undefined;
    if (!handler) return [{ kind: 'line', text: this.frame(tokens.unknown) }];
    if (this.failNext.delete(handler.key)) return [this.error(handler.key)];
    return handler.handle(args);
  }

  private async deliver(replies: Reply[]): Promise<void> {
    for (const reply of replies) {
      await this.latency();
      if (!this.isOpen) return; // the link dropped: nothing reaches the app
      if (reply.kind === 'line') for (const cb of [...this.lineListeners]) cb(reply.text);
      else for (const cb of [...this.binaryListeners]) cb(reply.bytes);
    }
  }

  private latency(): Promise<void> {
    const delayMs = this.options.responseDelayMs ?? 0;
    if (delayMs <= 0) return Promise.resolve();
    return new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  private buildHandlers(): Map<string, { key: CommandKey; handle: Handler }> {
    const byKey: Record<CommandKey, Handler> = {
      battery: () => [this.line('battery', [String(this.batteryPct), NOT_CHARGING])],
      firmware: () => [
        this.line('firmware', [this.options.firmwareVersion ?? SIMULATOR_FIRMWARE_VERSION]),
      ],
      mac: () => [this.line('mac', [this.options.hardwareId ?? SIMULATOR_HARDWARE_ID])],
      setTime: (args) => this.handleSetTime(args),
      space: () => [this.line('space', this.spaceValues())],
      recordState: () => [this.line('recordState', [this.recStateCode()])],
      recordStart: () => this.handleRecordStart(),
      recordStop: () => this.handleRecordStop(),
      pause: () => this.handleTransition('pause', 'recording', 'paused'),
      resume: () => this.handleTransition('resume', 'paused', 'recording'),
      listDirs: () => this.handleListDirs(),
      listFiles: (args) => this.handleListFiles(args[0] ?? ''),
      delete: (args) => this.handleDelete(args.join(this.dialect.separator)),
      syncFile: (args) => this.handleSyncFile(args.join(this.dialect.separator)),
      download: (args) => this.handleDownload(this.pathOf(args[0] ?? '', args[1] ?? '')),
      sessionKey: () => [this.line('sessionKey', [this.dialect.tokens.ok])],
      powerOff: () => [this.line('powerOff')],
    };
    const handlers = new Map<string, { key: CommandKey; handle: Handler }>();
    for (const key of Object.keys(byKey) as CommandKey[]) {
      handlers.set(this.dialect.commands[key].request, { key, handle: byKey[key] });
    }
    return handlers;
  }

  private recStateCode(): string {
    const codes = Object.entries(this.dialect.formats.recStateCodes);
    return codes.find(([, state]) => state === this.recState)?.[0] ?? '';
  }

  private spaceValues(): string[] {
    const total = this.options.totalBytes ?? SIMULATOR_TOTAL_BYTES;
    const used = [...this.files.values()].reduce((sum, file) => sum + file.bytes.length, 0);
    const bytesByField = { total, used, free: total - used };
    const { spaceFields, spaceUnitBytes } = this.dialect.formats;
    return spaceFields.map((field) => String(Math.floor(bytesByField[field] / spaceUnitBytes)));
  }

  private handleSetTime(args: string[]): Reply[] {
    const value = args[0] ?? '';
    if (value.length !== this.dialect.formats.time.length) return [this.error('setTime')];
    this.lastTimeArgument = value;
    return [this.line('setTime', [this.dialect.tokens.ok])];
  }

  private handleRecordStart(): Reply[] {
    if (this.recState !== 'idle') {
      // The real firmware refuses with its own frame (`MCU&REC&ERR`), declared as the second
      // accepted response of the command.
      const refusal = this.dialect.commands.recordStart.responses[1];
      return [refusal ? { kind: 'line', text: this.frame(refusal) } : this.error('recordStart')];
    }
    this.recState = 'recording';
    return [this.line('recordStart')];
  }

  private handleRecordStop(): Reply[] {
    if (this.recState !== 'idle') this.finishRecording();
    return [this.line('recordStop')];
  }

  private handleTransition(key: CommandKey, from: RecState, to: RecState): Reply[] {
    if (this.recState !== from) return [this.error(key)];
    this.recState = to;
    return [this.line(key)];
  }

  /** Stops the recording in progress and saves it as a new file in today's (UTC) folder. */
  private finishRecording(): void {
    const stoppedAt = this.now();
    this.recState = 'idle';
    this.addFile({
      folder: formatDeviceTime(stoppedAt, FOLDER_TIME_PATTERN),
      name: `${formatDeviceTime(stoppedAt, FILE_TIME_PATTERN)}${NEW_RECORDING_EXTENSION}`,
      bytes: fakeMp3Bytes(SIMULATOR_NEW_RECORDING_BYTES, this.files.size),
    });
  }

  private handleListDirs(): Reply[] {
    const folders = [...new Set([...this.files.values()].map((file) => file.folder))].sort();
    const summaryTag = this.dialect.commands.listDirs.terminators?.[0];
    const frames: Reply[] = [];
    if (folders.length > 0) {
      frames.push(this.line('listDirs', [folders.join(this.dialect.formats.folderListSeparator)]));
    }
    frames.push(
      summaryTag
        ? { kind: 'line', text: this.frame(summaryTag, [String(folders.length)]) }
        : this.line('listDirs', [this.dialect.tokens.end]),
    );
    return frames;
  }

  private handleListFiles(folder: string): Reply[] {
    const { fileFieldSeparator, fileListSeparator } = this.dialect.formats;
    const entries = [...this.files.values()]
      .filter((file) => file.folder === folder)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((file) => `${file.name}${fileFieldSeparator}${file.bytes.length}`);
    const emptyFrame = this.dialect.commands.listFiles.terminators?.[0];
    if (entries.length === 0 && emptyFrame) return [{ kind: 'line', text: this.frame(emptyFrame) }];

    const perFrame = this.options.filesPerListFrame ?? DEFAULT_FILES_PER_LIST_FRAME;
    const frames: Reply[] = [];
    for (let i = 0; i < entries.length; i += perFrame) {
      frames.push(this.line('listFiles', [entries.slice(i, i + perFrame).join(fileListSeparator)]));
    }
    frames.push(this.line('listFiles', [this.dialect.tokens.end]));
    return frames;
  }

  private handleDelete(path: string): Reply[] {
    return this.files.delete(path) ? [this.line('delete')] : [this.error('delete')];
  }

  private handleSyncFile(path: string): Reply[] {
    const file = this.files.get(path);
    if (!file) return [this.error('syncFile')];
    const chunkBytes = this.options.binaryChunkBytes ?? DEFAULT_BINARY_CHUNK_BYTES;
    const frames: Reply[] = [this.line('syncFile', [this.dialect.tokens.ok, String(file.bytes.length)])];
    for (let offset = 0; offset < file.bytes.length; offset += chunkBytes) {
      frames.push({ kind: 'binary', bytes: file.bytes.slice(offset, offset + chunkBytes) });
    }
    frames.push(this.line('syncFile', [this.dialect.tokens.end]));
    return frames;
  }

  /** `U` framing: the size answer, then exactly that many bytes and no end frame. */
  private handleDownload(path: string): Reply[] {
    const file = this.files.get(path);
    if (!file) return [this.error('download')];
    const chunkBytes = this.options.binaryChunkBytes ?? DEFAULT_BINARY_CHUNK_BYTES;
    const frames: Reply[] = [this.line('download', [String(file.bytes.length)])];
    for (let offset = 0; offset < file.bytes.length; offset += chunkBytes) {
      frames.push({ kind: 'binary', bytes: file.bytes.slice(offset, offset + chunkBytes) });
    }
    return frames;
  }

  /** Whether the simulated link is up (used by the direct file transfer). */
  get connected(): boolean {
    return this.isOpen;
  }
}

/**
 * File transfer for the simulator: reads the fake filesystem directly instead of going through
 * the (unverified) `SYNC` framing, so demo mode does not depend on that guess.
 */
export function createSimulatorFileTransfer(recorder: SimulatedRecorder): FileTransferFactory {
  return () => ({
    async download(file, onProgress) {
      if (!recorder.connected) {
        throw new DeviceProtocolError('not_connected', 'Simulated recorder is not connected');
      }
      const bytes = recorder.readFile(file);
      if (!bytes) {
        throw new DeviceProtocolError('device_error', `No such file on the device: ${file.folder}/${file.name}`);
      }
      for (let step = 1; step <= DIRECT_TRANSFER_PROGRESS_STEPS; step++) {
        await Promise.resolve();
        onProgress?.(step / DIRECT_TRANSFER_PROGRESS_STEPS);
      }
      return bytes.slice();
    },
  });
}
