/**
 * Replays frames captured from a real Pocket recorder (firmware 1.6) talking to the official app,
 * so the handshake and the `U` download framing stay compatible with the hardware.
 */
import { describe, expect, it } from '@jest/globals';

import { POCKET_BLE_PROFILE } from '../ble/profile';
import { POCKET_SESSION_KEY } from '../constants';
import { InMemoryFileStore } from '../file-store';
import type { BinaryNotifySource, LineTransport } from './line-transport';
import { createSizedDownloadFileTransfer } from './sized-download-file-transfer';
import { TextProtocolAdapter } from './text-protocol-adapter';

const FOLDER = '2026-11-23';
const FILE_NAME = 'PH261123163227';
const FILE_BYTES = Uint8Array.from({ length: 1000 }, (_, i) => i % 251);
const CHUNK_BYTES = 244;
const SHORT_IDLE_MS = 50;

interface FakeOptions {
  acceptKey?: boolean;
  /** Bytes actually sent after announcing `FILE_BYTES.length`. */
  bytesToSend?: number;
}

/** Answers like the captured firmware, but only after a valid `SK` handshake. */
class CapturedPocket implements LineTransport, BinaryNotifySource {
  readonly sent: string[] = [];
  private authenticated = false;
  private readonly lineListeners = new Set<(line: string) => void>();
  private readonly binaryListeners = new Set<(chunk: Uint8Array) => void>();

  constructor(private readonly options: FakeOptions = {}) {}

  async open(): Promise<void> {}
  async close(): Promise<void> {}

  onLine(cb: (line: string) => void): () => void {
    this.lineListeners.add(cb);
    return () => this.lineListeners.delete(cb);
  }

  async onBinary(cb: (chunk: Uint8Array) => void): Promise<() => void> {
    this.binaryListeners.add(cb);
    return () => this.binaryListeners.delete(cb);
  }

  async send(line: string): Promise<void> {
    this.sent.push(line);
    // Answer asynchronously, like BLE notifications.
    setTimeout(() => this.answer(line), 0);
  }

  private answer(line: string): void {
    if (line.startsWith('APP&SK&')) {
      this.authenticated = this.options.acceptKey ?? true;
      this.emit(this.authenticated ? 'MCU&SK&OK' : 'MCU&SK&ERR');
      return;
    }
    if (!this.authenticated) return; // the real firmware stays silent
    const replies: Record<string, string> = {
      'APP&MAC': 'MCU&MAC&f44c26087156',
      'APP&FW': 'MCU&FW&1.6',
      'APP&BAT': 'MCU&BAT&51',
      'APP&SPACE': 'MCU&SPA&058194&059634',
      'APP&STE': 'MCU&STE&0',
    };
    if (line === `APP&D&${FOLDER}&${FILE_NAME}`) {
      this.emit('MCU&D');
      return;
    }
    if (line === `APP&LIST&${FOLDER}`) {
      this.emit(`MCU&F&${FOLDER}&PH261123042155&18000`);
      this.emit(`MCU&F&${FOLDER}&${FILE_NAME}&43`);
      this.emit('MCU&LIST&002');
      return;
    }
    if (line === `APP&U&${FOLDER}&${FILE_NAME}`) {
      this.emit(`MCU&U&${FILE_BYTES.length}`);
      const bytes = FILE_BYTES.slice(0, this.options.bytesToSend ?? FILE_BYTES.length);
      for (let offset = 0; offset < bytes.length; offset += CHUNK_BYTES) {
        const chunk = bytes.slice(offset, offset + CHUNK_BYTES);
        for (const cb of [...this.binaryListeners]) cb(chunk);
      }
      return;
    }
    const reply = replies[line.startsWith('APP&T&') ? 'APP&T' : line];
    if (reply) this.emit(reply);
  }

  private emit(frame: string): void {
    for (const cb of [...this.lineListeners]) cb(frame);
  }
}

function setup(options: FakeOptions = {}) {
  const transport = new CapturedPocket(options);
  const fileStore = new InMemoryFileStore();
  const adapter = new TextProtocolAdapter({
    kind: 'pocket',
    name: 'Pocket',
    transport,
    fileStore,
    dialect: POCKET_BLE_PROFILE.dialect,
    sessionKey: POCKET_BLE_PROFILE.sessionKey,
    fileTransfer: (context) => createSizedDownloadFileTransfer(context, SHORT_IDLE_MS),
    syncClockOnConnect: false,
    commandTimeoutMs: 100,
  });
  return { transport, fileStore, adapter };
}

describe('Pocket protocol (captured traffic)', () => {
  it('sends the session handshake first and then reads the device identity', async () => {
    const { adapter, transport } = setup();
    const info = await adapter.connect();
    expect(transport.sent[0]).toBe(`APP&SK&${POCKET_SESSION_KEY}`);
    expect(info).toMatchObject({ hardwareId: 'f44c26087156', firmwareVersion: '1.6' });
  });

  it('fails to connect when the device rejects the session key', async () => {
    const { adapter } = setup({ acceptKey: false });
    await expect(adapter.connect()).rejects.toMatchObject({ code: 'auth_failed' });
  });

  it('reads battery and storage in megabytes', async () => {
    const { adapter } = setup();
    await adapter.connect();
    const status = await adapter.status();
    const megabyte = 1024 * 1024;
    expect(status).toMatchObject({
      batteryPct: 51,
      recording: 'idle',
      freeBytes: 58194 * megabyte,
      totalBytes: 59634 * megabyte,
    });
  });

  it('lists one file per MCU&F frame and stops at MCU&LIST&<count>', async () => {
    const { adapter } = setup();
    await adapter.connect();
    expect(await adapter.listFiles(FOLDER)).toEqual([
      {
        folder: FOLDER,
        name: 'PH261123042155',
        sizeBytes: 0,
        durationSec: 18000,
        recordedAt: '2026-11-23T04:21:55.000Z',
      },
      {
        folder: FOLDER,
        name: FILE_NAME,
        sizeBytes: 0,
        durationSec: 43,
        recordedAt: '2026-11-23T16:32:27.000Z',
      },
    ]);
  });

  it('deletes a file with APP&D&<folder>&<name>', async () => {
    const { adapter, transport } = setup();
    await adapter.connect();
    await adapter.delete({ folder: FOLDER, name: FILE_NAME, sizeBytes: 0 });
    expect(transport.sent).toContain(`APP&D&${FOLDER}&${FILE_NAME}`);
  });

  it('downloads a file with the U command until the announced size arrives', async () => {
    const { adapter, transport, fileStore } = setup();
    await adapter.connect();
    const progress: number[] = [];
    const uri = await adapter.download(
      { folder: FOLDER, name: FILE_NAME, sizeBytes: 0 },
      (p) => progress.push(p),
    );
    expect(transport.sent).toContain(`APP&U&${FOLDER}&${FILE_NAME}`);
    expect(fileStore.read(uri)).toEqual(FILE_BYTES);
    expect(progress[progress.length - 1]).toBe(1);
  });

  it('fails a download that stops before the announced size', async () => {
    const { adapter } = setup({ bytesToSend: 500 });
    await adapter.connect();
    await expect(
      adapter.download({ folder: FOLDER, name: FILE_NAME, sizeBytes: 0 }),
    ).rejects.toMatchObject({ code: 'incomplete_transfer' });
  });
});
