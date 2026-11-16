import { describe, expect, it } from '@jest/globals';

import { createSimulatorAdapter } from '../adapters/simulator';
import { InMemoryFileStore } from '../file-store';
import { createAdapter } from '../registry';
import {
  SIMULATOR_BATTERY_PCT,
  SIMULATOR_FIRMWARE_VERSION,
  SIMULATOR_HARDWARE_ID,
  SIMULATOR_NEW_RECORDING_BYTES,
  SIMULATOR_TOTAL_BYTES,
} from '../simulator/fixtures';
import { SimulatedRecorder } from '../simulator/simulated-recorder';
import type { DeviceEvent, DeviceFile } from '../types';
import { createSyncCommandFileTransfer } from './sync-command-file-transfer';

const NOW = new Date('2026-11-16T10:20:30Z');
const FIRST_FILE: DeviceFile = { folder: '2026-11-14', name: '20261114093000.mp3', sizeBytes: 640 };

function setup(options: { useSyncFraming?: boolean } = {}) {
  const recorder = new SimulatedRecorder({ now: () => NOW });
  const fileStore = new InMemoryFileStore();
  const adapter = createSimulatorAdapter({
    recorder,
    fileStore,
    fileTransfer: options.useSyncFraming ? createSyncCommandFileTransfer : undefined,
    commandTimeoutMs: 200,
    now: () => NOW,
  });
  return { recorder, fileStore, adapter };
}

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe('TextProtocolAdapter against the simulator', () => {
  it('connects, reads the device identity and sets the clock', async () => {
    const { adapter, recorder } = setup();
    const info = await adapter.connect();
    expect(info).toMatchObject({
      hardwareId: SIMULATOR_HARDWARE_ID,
      firmwareVersion: SIMULATOR_FIRMWARE_VERSION,
    });
    expect(adapter.kind).toBe('pocket');
    expect(recorder.lastTimeArgument).toBe('20261116102030');
  });

  it('reports battery, recording state and storage', async () => {
    const { adapter } = setup();
    await adapter.connect();
    const status = await adapter.status();
    expect(status).toMatchObject({
      batteryPct: SIMULATOR_BATTERY_PCT,
      charging: false,
      recording: 'idle',
      totalBytes: SIMULATOR_TOTAL_BYTES,
    });
    expect(status.freeBytes).toBe(SIMULATOR_TOTAL_BYTES - (640 + 960 + 1280 + 800));
  });

  it('lists the day folders', async () => {
    const { adapter } = setup();
    await adapter.connect();
    expect(await adapter.listFolders()).toEqual(['2026-11-14', '2026-11-15']);
  });

  it('lists files with size and recording date parsed from the name', async () => {
    const { adapter } = setup();
    await adapter.connect();
    expect(await adapter.listFiles('2026-11-14')).toEqual([
      {
        folder: '2026-11-14',
        name: '20261114093000.mp3',
        sizeBytes: 640,
        recordedAt: '2026-11-14T09:30:00.000Z',
      },
      {
        folder: '2026-11-14',
        name: '20261114151500.mp3',
        sizeBytes: 960,
        recordedAt: '2026-11-14T15:15:00.000Z',
      },
    ]);
    const second = await adapter.listFiles('2026-11-15');
    expect(second.map((file) => file.recordedAt)).toEqual([
      '2026-11-15T08:05:01.000Z',
      '2026-11-15T17:42:33.000Z',
    ]);
  });

  it('returns an empty list for a folder without files', async () => {
    const { adapter } = setup();
    await adapter.connect();
    expect(await adapter.listFiles('1999-01-01')).toEqual([]);
  });

  it('accumulates lists longer than one frame', async () => {
    const recorder = new SimulatedRecorder({ filesPerListFrame: 1 });
    const adapter = createSimulatorAdapter({ recorder, fileStore: new InMemoryFileStore() });
    await adapter.connect();
    expect(await adapter.listFiles('2026-11-15')).toHaveLength(2);
  });

  it('downloads a file to the file store and reports progress', async () => {
    const { adapter, fileStore, recorder } = setup();
    await adapter.connect();
    const progress: number[] = [];
    const uri = await adapter.download(FIRST_FILE, (p) => progress.push(p));
    expect(fileStore.read(uri)).toEqual(recorder.readFile(FIRST_FILE));
    expect(uri).toContain('2026-11-14/20261114093000.mp3');
    expect(progress[progress.length - 1]).toBe(1);
  });

  it('downloads through the best-effort SYNC framing (command + binary notifications)', async () => {
    const { adapter, fileStore, recorder } = setup({ useSyncFraming: true });
    await adapter.connect();
    const progress: number[] = [];
    const uri = await adapter.download(FIRST_FILE, (p) => progress.push(p));
    expect(fileStore.read(uri)).toEqual(recorder.readFile(FIRST_FILE));
    expect(progress.length).toBeGreaterThan(1);
    expect(progress[progress.length - 1]).toBe(1);
    // The queue is free again after the transfer.
    expect((await adapter.status()).recording).toBe('idle');
  });

  it('fails a SYNC download of a missing file with a device error', async () => {
    const { adapter } = setup({ useSyncFraming: true });
    await adapter.connect();
    await expect(
      adapter.download({ folder: '2026-11-14', name: 'missing.mp3', sizeBytes: 10 }),
    ).rejects.toMatchObject({ code: 'device_error', response: 'MCU&SYNC&ERR' });
  });

  it('deletes a file from the device', async () => {
    const { adapter } = setup();
    await adapter.connect();
    await adapter.delete(FIRST_FILE);
    const remaining = await adapter.listFiles('2026-11-14');
    expect(remaining.map((file) => file.name)).toEqual(['20261114151500.mp3']);
    await expect(adapter.delete(FIRST_FILE)).rejects.toMatchObject({
      code: 'device_error',
      response: 'MCU&D&ERR',
    });
  });

  it('starts and stops a recording, which creates a new file', async () => {
    const { adapter } = setup();
    await adapter.connect();
    const events: DeviceEvent[] = [];
    adapter.onEvent((event) => events.push(event));

    await adapter.startRecording();
    expect((await adapter.status()).recording).toBe('recording');
    await expect(adapter.startRecording()).rejects.toMatchObject({
      code: 'device_error',
      response: 'MCU&REC&ERR',
    });

    await adapter.stopRecording();
    expect((await adapter.status()).recording).toBe('idle');
    expect(await adapter.listFolders()).toContain('2026-11-16');
    expect(await adapter.listFiles('2026-11-16')).toEqual([
      {
        folder: '2026-11-16',
        name: '20261116102030.mp3',
        sizeBytes: SIMULATOR_NEW_RECORDING_BYTES,
        recordedAt: NOW.toISOString(),
      },
    ]);
    expect(events).toEqual([
      { type: 'recording_state', state: 'recording' },
      { type: 'recording_state', state: 'idle' },
      { type: 'recording_finished' },
    ]);
  });

  it('pauses and resumes', async () => {
    const { adapter } = setup();
    await adapter.connect();
    await expect(adapter.pause()).rejects.toMatchObject({ code: 'device_error' });
    await adapter.startRecording();
    await adapter.pause();
    expect((await adapter.status()).recording).toBe('paused');
    await adapter.resume();
    expect((await adapter.status()).recording).toBe('recording');
  });

  it('emits events for frames pushed by the device (record button)', async () => {
    const { adapter, recorder } = setup();
    await adapter.connect();
    await adapter.status();
    const events: DeviceEvent[] = [];
    const unsubscribe = adapter.onEvent((event) => events.push(event));

    recorder.pressRecordButton();
    await flush();
    recorder.pressRecordButton();
    recorder.pushLine('MCU&REC&CALL');
    await flush();
    expect(events).toEqual([
      { type: 'recording_state', state: 'recording' },
      { type: 'recording_state', state: 'idle' },
      { type: 'recording_finished' },
      { type: 'raw', line: 'MCU&REC&CALL' },
    ]);

    unsubscribe();
    recorder.pressRecordButton();
    await flush();
    expect(events).toHaveLength(4);
  });

  it('sends raw commands', async () => {
    const { adapter } = setup();
    await adapter.connect();
    expect(await adapter.raw('APP&BAT')).toBe(`MCU&BAT&${SIMULATOR_BATTERY_PCT}&0`);
    await expect(adapter.raw('APP&NOPE')).rejects.toMatchObject({ code: 'unknown_command' });
  });

  it('degrades gracefully when an optional query fails', async () => {
    const { adapter, recorder } = setup();
    await adapter.connect();
    recorder.failNextCommand('battery');
    const status = await adapter.status();
    expect(status.batteryPct).toBeUndefined();
    expect(status.recording).toBe('idle');
  });

  it('exposes capabilities and refuses commands when disconnected', async () => {
    const { adapter } = setup();
    expect(adapter.capabilities()).toMatchObject({
      listFiles: true,
      download: true,
      delete: true,
      recordControl: true,
      liveAudio: false,
      wifiTransfer: false,
    });
    await expect(adapter.listFolders()).rejects.toMatchObject({ code: 'not_connected' });
    await adapter.connect();
    await adapter.disconnect();
    await expect(adapter.status()).rejects.toMatchObject({ code: 'not_connected' });
  });
});

describe('createAdapter', () => {
  it('builds the simulator adapter without loading native BLE', async () => {
    const adapter = createAdapter({ kind: 'simulator' }, { fileStore: new InMemoryFileStore() });
    const info = await adapter.connect();
    expect(info.hardwareId).toBe(SIMULATOR_HARDWARE_ID);
    expect(await adapter.listFolders()).toHaveLength(2);
    await adapter.disconnect();
  });
});
