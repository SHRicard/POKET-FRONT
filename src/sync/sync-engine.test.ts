import { describe, expect, it, jest } from '@jest/globals';

import { createSimulatorAdapter } from '../devices/adapters/simulator';
import { InMemoryFileStore } from '../devices/file-store';
import { SimulatedRecorder } from '../devices/simulator/simulated-recorder';
import { devicePathOf, type RecorderAdapter } from '../devices/types';
import { InMemoryKeyValueStore, KeyValueSyncLedger } from './ledger';
import {
  SyncEngine,
  type SyncEngineDeps,
  type SyncProgress,
  type SyncSettings,
  type UploadInput,
} from './sync-engine';

const DEVICE_ID = 'dev-1';
const NOW = new Date('2026-11-16T10:20:30Z');
const ALL_PATHS = [
  '2026-11-15/PH261115174233.mp3',
  '2026-11-15/20261115080501.mp3',
  '2026-11-14/20261114151500.mp3',
  '2026-11-14/20261114093000.mp3',
];

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

interface Harness {
  recorder: SimulatedRecorder;
  adapter: RecorderAdapter;
  ledger: KeyValueSyncLedger;
  settings: SyncSettings;
  uploads: UploadInput[];
  remotePaths: string[];
  /** Device paths whose upload must fail. */
  failingUploads: Set<string>;
  /** Hook invoked at the start of every upload. */
  onUpload: (input: UploadInput) => void | Promise<void>;
  log: jest.Mock;
  engine: SyncEngine;
  newEngine(overrides?: Partial<SyncEngineDeps>): SyncEngine;
  devicePaths(): string[];
}

async function createHarness(options: { connect?: boolean } = {}): Promise<Harness> {
  const recorder = new SimulatedRecorder({ now: () => NOW });
  const fileStore = new InMemoryFileStore();
  const adapter = createSimulatorAdapter({ recorder, fileStore });
  const hardwareId = options.connect === false ? 'unknown' : (await adapter.connect()).hardwareId;

  const harness = {
    recorder,
    adapter,
    ledger: new KeyValueSyncLedger(new InMemoryKeyValueStore(), () => NOW),
    settings: { privacyMode: false, autoImport: true, deleteAfterUpload: false },
    uploads: [],
    remotePaths: [],
    failingUploads: new Set<string>(),
    onUpload: () => undefined,
    log: jest.fn(),
    devicePaths: () => recorder.listDeviceFiles().map(devicePathOf).sort(),
  } as unknown as Harness;

  harness.newEngine = (overrides = {}) =>
    new SyncEngine({
      adapter,
      device: { id: DEVICE_ID, hardwareId },
      ledger: harness.ledger,
      remote: { listUploadedPaths: async () => [...harness.remotePaths] },
      uploader: {
        upload: async (input) => {
          await harness.onUpload(input);
          if (harness.failingUploads.has(input.devicePath)) throw new Error('network down');
          harness.uploads.push(input);
          return { recordingId: `rec-${harness.uploads.length}` };
        },
      },
      settings: () => harness.settings,
      hash: async (uri) => `sha256-of-${uri}`,
      readHeader: (uri, length) => fileStore.readHead(uri, length),
      log: harness.log,
      now: () => NOW,
      ...overrides,
    });
  harness.engine = harness.newEngine();
  return harness;
}

describe('SyncEngine', () => {
  it('imports the 4 recordings of the device', async () => {
    const h = await createHarness();
    const progress: SyncProgress[] = [];
    const result = await h.engine.run({ onProgress: (p) => progress.push(p) });

    expect(result).toEqual({ imported: 4, failed: [] });
    expect(h.uploads.map((upload) => upload.devicePath)).toEqual(ALL_PATHS);
    expect(h.uploads[0]).toEqual({
      localUri: expect.stringContaining('2026-11-15/PH261115174233.mp3'),
      deviceId: DEVICE_ID,
      deviceKind: 'pocket',
      devicePath: '2026-11-15/PH261115174233.mp3',
      recordedAt: '2026-11-15T17:42:33.000Z',
      mime: 'audio/mpeg',
      sizeBytes: 800,
      sha256: expect.stringMatching(/^sha256-of-/),
    });

    const entries = await h.ledger.list((await h.adapter.connect()).hardwareId);
    expect(entries.map((entry) => entry.device_path).sort()).toEqual([...ALL_PATHS].sort());
    expect(entries.every((entry) => entry.state === 'imported')).toBe(true);
    expect(entries.find((e) => e.device_path === ALL_PATHS[0])?.recording_id).toBe('rec-1');

    expect(progress[0]).toEqual({ phase: 'listing', current: 0, total: 0 });
    expect(progress[progress.length - 1]).toEqual({ phase: 'done', current: 4, total: 4 });
    const phasesOfFirstFile = progress.filter((p) => p.current === 1).map((p) => p.phase);
    expect(phasesOfFirstFile[0]).toBe('downloading');
    expect(phasesOfFirstFile[phasesOfFirstFile.length - 1]).toBe('uploading');
    expect(progress.some((p) => p.phase === 'downloading' && p.fileProgress === 1)).toBe(true);
    // Nothing is deleted unless the user asked for it.
    expect(h.devicePaths()).toHaveLength(4);
  });

  it('imports nothing on a second run (ledger, layer L1)', async () => {
    const h = await createHarness();
    await h.engine.run();
    const second = await h.engine.run();
    expect(second).toEqual({ imported: 0, failed: [] });
    expect(h.uploads).toHaveLength(4);
  });

  it('imports nothing when the backend already has the files (layer L3)', async () => {
    const h = await createHarness();
    h.remotePaths.push(...ALL_PATHS);
    expect(await h.engine.run()).toEqual({ imported: 0, failed: [] });
    expect(h.uploads).toHaveLength(0);
  });

  it('never re-imports a recording the user deleted permanently (layer L0)', async () => {
    const h = await createHarness();
    const hardwareId = (await h.adapter.connect()).hardwareId;
    await h.ledger.markPermanentlyDeleted(hardwareId, ALL_PATHS[0]);
    const result = await h.engine.run();
    expect(result.imported).toBe(3);
    expect(h.uploads.map((upload) => upload.devicePath)).not.toContain(ALL_PATHS[0]);
  });

  it('skips files that already exist as local recordings (layer L2)', async () => {
    const h = await createHarness();
    const engine = h.newEngine({ localDevicePaths: async () => [ALL_PATHS[1]] });
    expect((await engine.run()).imported).toBe(3);
  });

  it('skips while the device is recording and resumes afterwards', async () => {
    const h = await createHarness();
    await h.adapter.startRecording?.();
    expect(await h.engine.run({ manual: true })).toEqual({
      skipped: 'device_recording',
      imported: 0,
      failed: [],
    });
    expect(h.uploads).toHaveLength(0);

    await h.adapter.stopRecording?.();
    const result = await h.engine.run();
    expect(result.imported).toBe(5); // the 4 fixtures + the recording just finished
    expect(h.uploads[0].devicePath).toBe('2026-11-16/20261116102030.mp3');
  });

  it('skips in privacy mode, even when triggered manually', async () => {
    const h = await createHarness();
    h.settings.privacyMode = true;
    expect((await h.engine.run()).skipped).toBe('privacy_mode');
    expect((await h.engine.run({ manual: true })).skipped).toBe('privacy_mode');
    expect(h.uploads).toHaveLength(0);
  });

  it('skips automatic runs when disabled by the user, but not manual ones', async () => {
    const h = await createHarness();
    h.settings.autoImport = false;
    expect((await h.engine.run()).skipped).toBe('disabled_by_user');
    expect((await h.engine.run({ manual: true })).imported).toBe(4);
  });

  it('skips when the device is not connected', async () => {
    const h = await createHarness({ connect: false });
    expect((await h.engine.run()).skipped).toBe('not_connected');
    expect(h.log).toHaveBeenCalled();
  });

  it('refuses to run twice at the same time', async () => {
    const h = await createHarness();
    const first = h.engine.run();
    expect(h.engine.isRunning).toBe(true);
    expect(await h.engine.run()).toEqual({ skipped: 'already_running', imported: 0, failed: [] });
    expect((await first).imported).toBe(4);
    expect(h.engine.isRunning).toBe(false);
  });

  it('keeps going when one file fails and retries it on the next run', async () => {
    const h = await createHarness();
    const hardwareId = (await h.adapter.connect()).hardwareId;
    h.failingUploads.add(ALL_PATHS[1]);

    const first = await h.engine.run();
    expect(first.imported).toBe(3);
    expect(first.failed).toEqual([
      { file: expect.objectContaining({ name: '20261115080501.mp3' }), error: 'network down' },
    ]);
    // The ledger entry is written only after a successful upload.
    expect(await h.ledger.get(hardwareId, ALL_PATHS[1])).toBeNull();

    h.failingUploads.clear();
    const second = await h.engine.run();
    expect(second).toEqual({ imported: 1, failed: [] });
    expect(h.uploads.map((upload) => upload.devicePath)).toEqual([
      ALL_PATHS[0],
      ALL_PATHS[2],
      ALL_PATHS[3],
      ALL_PATHS[1],
    ]);
  });

  it('reports a failing download without stopping the rest', async () => {
    const h = await createHarness();
    const download = h.adapter.download.bind(h.adapter);
    jest.spyOn(h.adapter, 'download').mockImplementation(async (file, onProgress) => {
      if (devicePathOf(file) === ALL_PATHS[2]) throw new Error('transfer aborted');
      return download(file, onProgress);
    });
    const result = await h.engine.run();
    expect(result.imported).toBe(3);
    expect(result.failed.map((failure) => failure.error)).toEqual(['transfer aborted']);
  });

  it('rejects downloads that do not start with an audio header', async () => {
    const h = await createHarness();
    h.recorder.addFile({
      folder: '2026-11-13',
      name: '20261113120000.mp3',
      bytes: Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
    });
    const result = await h.engine.run();
    expect(result.imported).toBe(4);
    expect(result.failed).toEqual([
      {
        file: expect.objectContaining({ name: '20261113120000.mp3' }),
        error: 'Downloaded file does not start with an audio header',
      },
    ]);
    expect(h.uploads.map((upload) => upload.devicePath)).not.toContain('2026-11-13/20261113120000.mp3');
  });

  it('resumes an interrupted run with only the remaining files', async () => {
    const h = await createHarness();
    let uploadsStarted = 0;
    h.onUpload = async () => {
      uploadsStarted += 1;
      if (uploadsStarted === 2) {
        h.recorder.pressRecordButton(); // a recording starts in the middle of the sync
        await flush();
      }
    };
    const first = await h.engine.run();
    expect(first).toEqual({ imported: 2, failed: [], interruptedBy: 'device_recording' });

    h.onUpload = () => undefined;
    expect((await h.engine.run()).skipped).toBe('device_recording');
    h.recorder.pressRecordButton(); // stop: saves a 5th file
    await flush();

    const resumed = await h.engine.run();
    expect(resumed).toEqual({ imported: 3, failed: [] });
    expect(new Set(h.uploads.map((upload) => upload.devicePath)).size).toBe(5);
  });

  describe('delete after upload', () => {
    it('deletes from the device only after the upload is confirmed', async () => {
      const h = await createHarness();
      h.settings.deleteAfterUpload = true;
      const presentWhileUploading: boolean[] = [];
      h.onUpload = (input) => {
        presentWhileUploading.push(h.devicePaths().includes(input.devicePath));
      };
      h.failingUploads.add(ALL_PATHS[3]);

      const result = await h.engine.run();
      expect(result.imported).toBe(3);
      expect(presentWhileUploading).toEqual([true, true, true, true]);
      // Uploaded files are gone; the one whose upload failed is still on the device.
      expect(h.devicePaths()).toEqual([ALL_PATHS[3]]);
    });

    it('also cleans files the backend already held before the setting was enabled', async () => {
      const h = await createHarness();
      h.remotePaths.push(ALL_PATHS[0], ALL_PATHS[1]);
      h.settings.deleteAfterUpload = true;
      expect(await h.engine.run()).toEqual({ imported: 2, failed: [] });
      expect(h.devicePaths()).toEqual([]);
    });

    it('never cleans a file that is only in the local ledger, not confirmed by the backend', async () => {
      const h = await createHarness();
      await h.engine.run();
      h.settings.deleteAfterUpload = true;
      await h.engine.run();
      expect(h.devicePaths()).toHaveLength(4);
    });

    it('keeps files on the device when the setting is off', async () => {
      const h = await createHarness();
      await h.engine.run();
      expect(h.devicePaths()).toHaveLength(4);
    });

    it('does not delete when the adapter lacks the delete capability', async () => {
      const h = await createHarness();
      h.settings.deleteAfterUpload = true;
      const capabilities = h.adapter.capabilities();
      jest.spyOn(h.adapter, 'capabilities').mockReturnValue({ ...capabilities, delete: false });
      expect((await h.engine.run()).imported).toBe(4);
      expect(h.devicePaths()).toHaveLength(4);
    });

    it('still counts the import when the delete itself fails', async () => {
      const h = await createHarness();
      h.settings.deleteAfterUpload = true;
      h.recorder.failNextCommand('delete');
      const result = await h.engine.run();
      expect(result).toEqual({ imported: 4, failed: [] });
      expect(h.devicePaths()).toEqual([ALL_PATHS[0]]);
      expect(h.log).toHaveBeenCalledWith(
        expect.stringContaining(ALL_PATHS[0]),
        expect.objectContaining({ code: 'device_error' }),
      );
    });
  });
});
