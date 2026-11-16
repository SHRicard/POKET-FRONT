import { devicePathOf, type DeviceFile, type RecState, type RecorderAdapter } from '../devices/types';
import { AUDIO_HEADER_PROBE_BYTES, detectAudioContainer } from './audio-header';
import { FALLBACK_AUDIO_MIME, mimeFromContainer, mimeFromFileName, parseRecordedAt } from './filename';
import type { SyncLedger } from './ledger';
import { planSync, selectFolders } from './planner';

export interface RemoteRecordingsPort {
  /** Device paths (`folder/file`) the backend already holds for this device. */
  listUploadedPaths(deviceId: string): Promise<string[]>;
}

export interface UploadInput {
  localUri: string;
  deviceId: string;
  deviceKind: string;
  devicePath: string;
  recordedAt: string;
  mime: string;
  /** Undefined when the device did not report it: the uploader measures the file. */
  sizeBytes?: number;
  sha256: string;
}

export interface UploadPort {
  /** Must resolve only once the backend confirmed the upload. */
  upload(input: UploadInput): Promise<{ recordingId: string }>;
}

export interface SyncSettings {
  privacyMode: boolean;
  autoImport: boolean;
  deleteAfterUpload: boolean;
}

export interface SyncProgress {
  phase: 'listing' | 'downloading' | 'uploading' | 'done';
  /** 1-based index of the file being processed (0 while listing). */
  current: number;
  total: number;
  file?: DeviceFile;
  /** 0..1 progress of the current download. */
  fileProgress?: number;
}

export type SyncSkipReason =
  | 'already_running'
  | 'device_recording'
  | 'privacy_mode'
  | 'disabled_by_user'
  | 'not_connected';

/** Why a run that had already started stopped before processing every pending file. */
export type SyncInterruption = Extract<SyncSkipReason, 'device_recording' | 'privacy_mode'>;

export interface SyncResult {
  skipped?: SyncSkipReason;
  /** Set when the run stopped early; the remaining files are picked up by the next run. */
  interruptedBy?: SyncInterruption;
  imported: number;
  failed: { file: DeviceFile; error: string }[];
}

export interface SyncEngineDeps {
  adapter: RecorderAdapter;
  /** `id`: backend device id; `hardwareId`: id reported by the device itself. */
  device: { id: string; hardwareId: string };
  ledger: SyncLedger;
  remote: RemoteRecordingsPort;
  uploader: UploadPort;
  settings: () => SyncSettings;
  /** SHA-256 (hex) of the local file at the given URI. */
  hash: (bytesOrUri: string) => Promise<string>;
  /**
   * Reads the first bytes of a downloaded file so its audio header can be validated before
   * uploading. Default implementation: `readFileHeader`. Without it the check is skipped.
   */
  readHeader?: (uri: string, length: number) => Promise<Uint8Array>;
  /** Layer L2: device paths of local recordings from this device that are not in the ledger. */
  localDevicePaths?: (deviceId: string) => Promise<string[]>;
  /** Only look at the N most recent day folders. Default: all of them. */
  maxFolders?: number;
  /** Receives non-fatal problems (e.g. a file could not be deleted after its upload). */
  log?: (message: string, error?: unknown) => void;
  now?: () => Date;
}

export interface SyncRunOptions {
  /** Triggered by the user ("Sync" button): ignores the `autoImport` setting. */
  manual?: boolean;
  onProgress?: (p: SyncProgress) => void;
}

const BUSY_REC_STATES: readonly RecState[] = ['recording', 'paused'];
const INVALID_AUDIO_MESSAGE = 'Downloaded file does not start with an audio header';

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function defaultLog(message: string, error?: unknown): void {
  console.warn(`[sync] ${message}`, error ?? '');
}

/**
 * Brings new recordings from a device to the backend without duplicates (docs/04).
 *
 * Guarantees:
 *  - one run at a time; skip conditions are evaluated before touching the device;
 *  - idempotent: a file is recorded in the ledger only after its upload is confirmed, and
 *    anything in the ledger / local library / backend is never imported again;
 *  - resumable: an interrupted run simply leaves the remaining files for the next one;
 *  - a file is deleted from the device only after a confirmed upload, when the user enabled it
 *    and the adapter can delete; with that setting on, files the backend already holds (synced
 *    before it was enabled) are removed from the device as well;
 *  - one failing file does not stop the others.
 */
export class SyncEngine {
  private running = false;
  private readonly log: (message: string, error?: unknown) => void;
  private readonly now: () => Date;

  constructor(private readonly deps: SyncEngineDeps) {
    this.log = deps.log ?? defaultLog;
    this.now = deps.now ?? (() => new Date());
  }

  get isRunning(): boolean {
    return this.running;
  }

  async run(opts: SyncRunOptions = {}): Promise<SyncResult> {
    if (this.running) return { skipped: 'already_running', imported: 0, failed: [] };
    this.running = true;
    try {
      return await this.runExclusive(opts);
    } finally {
      this.running = false;
    }
  }

  private async runExclusive(opts: SyncRunOptions): Promise<SyncResult> {
    const skipped = await this.skipReason(opts.manual ?? false);
    if (skipped) return { skipped, imported: 0, failed: [] };

    const report = opts.onProgress ?? (() => undefined);
    report({ phase: 'listing', current: 0, total: 0 });
    const { pending, alreadyInCloud } = await this.findPendingFiles();

    const recordingWatch = this.watchForRecordingStart();
    try {
      const result = await this.importAll(pending, report, recordingWatch.started);
      if (!result.interruptedBy) {
        for (const file of alreadyInCloud) await this.deleteFromDeviceIfAllowed(file);
      }
      report({ phase: 'done', current: pending.length, total: pending.length });
      return result;
    } finally {
      recordingWatch.stop();
    }
  }

  /** Conditions of docs/04 §3. A manual run only bypasses "disabled by user". */
  private async skipReason(manual: boolean): Promise<SyncSkipReason | undefined> {
    const settings = this.deps.settings();
    if (settings.privacyMode) return 'privacy_mode';
    if (!manual && !settings.autoImport) return 'disabled_by_user';

    let recording: RecState;
    try {
      recording = (await this.deps.adapter.status()).recording;
    } catch (error) {
      this.log('device status unavailable, treating the device as not connected', error);
      return 'not_connected';
    }
    return BUSY_REC_STATES.includes(recording) ? 'device_recording' : undefined;
  }

  /**
   * `pending`: files to import. `alreadyInCloud`: files the backend confirms it holds, the only
   * ones that may be cleaned from the device without importing them again.
   */
  private async findPendingFiles(): Promise<{ pending: DeviceFile[]; alreadyInCloud: DeviceFile[] }> {
    const { adapter, device, ledger, remote } = this.deps;
    const folders = selectFolders(await adapter.listFolders(), this.deps.maxFolders);
    const files: DeviceFile[] = [];
    for (const folder of folders) files.push(...(await adapter.listFiles(folder)));

    const remoteDevicePaths = await remote.listUploadedPaths(device.id);
    const plan = planSync({
      files,
      ledgerEntries: await ledger.list(device.hardwareId),
      localDevicePaths: (await this.deps.localDevicePaths?.(device.id)) ?? [],
      remoteDevicePaths,
    });
    const inCloud = new Set(remoteDevicePaths);
    const alreadyInCloud = plan.skipped
      .map(({ file }) => file)
      .filter((file) => inCloud.has(devicePathOf(file)));
    return { pending: plan.pending, alreadyInCloud };
  }

  /** Notices a recording that starts in the middle of a run ("sync interrupted by recording"). */
  private watchForRecordingStart(): { started: () => boolean; stop: () => void } {
    let started = false;
    const unsubscribe = this.deps.adapter.onEvent?.((event) => {
      if (event.type === 'recording_state' && BUSY_REC_STATES.includes(event.state)) started = true;
    });
    return { started: () => started, stop: () => unsubscribe?.() };
  }

  private interruption(recordingStarted: () => boolean): SyncInterruption | undefined {
    if (recordingStarted()) return 'device_recording';
    if (this.deps.settings().privacyMode) return 'privacy_mode';
    return undefined;
  }

  private async importAll(
    pending: DeviceFile[],
    report: (p: SyncProgress) => void,
    recordingStarted: () => boolean,
  ): Promise<SyncResult> {
    const result: SyncResult = { imported: 0, failed: [] };
    for (const [index, file] of pending.entries()) {
      const interruptedBy = this.interruption(recordingStarted);
      if (interruptedBy) {
        result.interruptedBy = interruptedBy;
        break;
      }
      const position = { current: index + 1, total: pending.length, file };
      try {
        await this.importFile(file, (step) => report({ ...position, ...step }));
        result.imported += 1;
      } catch (error) {
        // One bad file must not abort the rest: record it and keep going.
        result.failed.push({ file, error: describe(error) });
      }
    }
    return result;
  }

  private async importFile(
    file: DeviceFile,
    report: (step: Pick<SyncProgress, 'phase' | 'fileProgress'>) => void,
  ): Promise<void> {
    const { adapter, device, uploader, ledger } = this.deps;
    report({ phase: 'downloading', fileProgress: 0 });
    const localUri = await adapter.download(file, (fileProgress) =>
      report({ phase: 'downloading', fileProgress }),
    );
    const container = await this.assertAudioFile(localUri);
    // Names without extension (Pocket) get their type from the contents.
    const nameMime = mimeFromFileName(file.name);
    const mime = nameMime === FALLBACK_AUDIO_MIME && container ? mimeFromContainer(container) : nameMime;
    const sha256 = await this.deps.hash(localUri);

    report({ phase: 'uploading' });
    const devicePath = devicePathOf(file);
    const { recordingId } = await uploader.upload({
      localUri,
      deviceId: device.id,
      deviceKind: adapter.kind,
      devicePath,
      recordedAt: file.recordedAt ?? parseRecordedAt(file.name) ?? this.now().toISOString(),
      mime,
      sizeBytes: file.sizeBytes > 0 ? file.sizeBytes : undefined,
      sha256,
    });

    // Only now is the file safe in the cloud: remember it, then (optionally) free device space.
    await ledger.markImported({
      device_hardware_id: device.hardwareId,
      device_path: devicePath,
      size_bytes: file.sizeBytes,
      imported_at: this.now().toISOString(),
      recording_id: recordingId,
    });
    await this.deleteFromDeviceIfAllowed(file);
  }

  /** Rejects files that do not start with an audio header; returns the detected container. */
  private async assertAudioFile(localUri: string): Promise<string | null> {
    if (!this.deps.readHeader) return null;
    const header = await this.deps.readHeader(localUri, AUDIO_HEADER_PROBE_BYTES);
    const container = detectAudioContainer(header);
    if (!container) throw new Error(INVALID_AUDIO_MESSAGE);
    return container;
  }

  /** Runs strictly after the backend confirmed it holds the file. A failed delete is reported, not fatal. */
  private async deleteFromDeviceIfAllowed(file: DeviceFile): Promise<void> {
    const { adapter } = this.deps;
    if (!this.deps.settings().deleteAfterUpload) return;
    if (!adapter.capabilities().delete || !adapter.delete) return;
    try {
      await adapter.delete(file);
    } catch (error) {
      this.log(`could not delete ${devicePathOf(file)} from the device after upload`, error);
    }
  }
}
