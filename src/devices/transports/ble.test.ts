import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { POCKET_BLE_PROFILE } from '../ble/profile';
import { POCKET_AUDIO_NOTIFY_UUID, POCKET_NOTIFY_UUID, POCKET_WRITE_UUID } from '../constants';
import { base64Decode, base64Encode, utf8Decode, utf8Encode } from '../encoding';
import {
  BleLineTransport,
  type BleDevicePort,
  type BleManagerPort,
  type BleMonitorListener,
} from './ble';
import { LineAssembler } from './line-assembler';

const DEVICE_ID = 'AA:BB:CC:DD:EE:FF';
const SMALL_MTU = 23;
const SMALL_MTU_PAYLOAD = 20;
const NO_PROPS = {
  isNotifiable: false,
  isIndicatable: false,
  isWritableWithResponse: false,
  isWritableWithoutResponse: false,
};

function createFakeBle(mtu = SMALL_MTU) {
  const monitors = new Map<string, BleMonitorListener>();
  const writes: { characteristic: string; text: string }[] = [];
  const state = {
    connected: false,
    requestedMtu: 0,
    onDisconnected: (_error: Error | null, _device: unknown): void => undefined,
  };

  const device: BleDevicePort = {
    mtu,
    discoverAllServicesAndCharacteristics: async () => undefined,
    characteristicsForService: async () => [
      { uuid: POCKET_WRITE_UUID, ...NO_PROPS, isWritableWithResponse: true },
      { uuid: POCKET_NOTIFY_UUID, ...NO_PROPS, isNotifiable: true },
      { uuid: POCKET_AUDIO_NOTIFY_UUID, ...NO_PROPS, isNotifiable: true },
    ],
    monitorCharacteristicForService: (_service, characteristic, listener) => {
      monitors.set(characteristic, listener);
      return { remove: () => monitors.delete(characteristic) };
    },
    writeCharacteristicWithResponseForService: async (_service, characteristic, value) => {
      writes.push({ characteristic, text: utf8Decode(base64Decode(value)) });
    },
    writeCharacteristicWithoutResponseForService: async () => {
      throw new Error('unexpected write without response');
    },
  };
  const manager: BleManagerPort = {
    connectToDevice: async (_id, options) => {
      state.connected = true;
      state.requestedMtu = options?.requestMTU ?? 0;
      return device;
    },
    isDeviceConnected: async () => state.connected,
    cancelDeviceConnection: async () => {
      state.connected = false;
    },
    onDeviceDisconnected: (_id, listener) => {
      state.onDisconnected = listener;
      return { remove: () => undefined };
    },
  };
  const notify = (characteristic: string, bytes: Uint8Array) =>
    monitors.get(characteristic)?.(null, { value: base64Encode(bytes) });
  return { manager, monitors, writes, state, notify };
}

describe('base64 / utf8 helpers', () => {
  it('round-trips every padding length', () => {
    for (const text of ['', 'A', 'AB', 'ABC', 'APP&LIST_DIRS', 'señal ☎ 🎙']) {
      const bytes = utf8Encode(text);
      expect(utf8Decode(base64Decode(base64Encode(bytes)))).toBe(text);
    }
  });

  it('matches known base64 vectors', () => {
    expect(base64Encode(utf8Encode('APP&BAT'))).toBe('QVBQJkJBVA==');
    expect(utf8Decode(base64Decode('TUNVJkJBVCY4Mg=='))).toBe('MCU&BAT&82');
  });

  it('rejects invalid base64', () => {
    expect(() => base64Decode('@@@@')).toThrow(/Invalid base64/);
  });
});

describe('LineAssembler', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  function setup(terminator = '') {
    const lines: string[] = [];
    const assembler = new LineAssembler({
      frameHead: 'MCU&',
      terminator,
      maxChunkBytes: () => SMALL_MTU_PAYLOAD,
      onLine: (line) => lines.push(line),
    });
    return { lines, push: (text: string) => assembler.push(utf8Encode(text)) };
  }

  it('emits a short notification as one line', () => {
    const { lines, push } = setup();
    push('MCU&BAT&82');
    expect(lines).toEqual(['MCU&BAT&82']);
  });

  it('joins an answer split across MTU-sized notifications', () => {
    const { lines, push } = setup();
    push('MCU&LIST&20261114093'); // exactly 20 bytes: more may follow
    expect(lines).toEqual([]);
    push('000.mp3:640');
    expect(lines).toEqual(['MCU&LIST&20261114093000.mp3:640']);
  });

  it('flushes a full-size packet when nothing follows', () => {
    jest.useFakeTimers();
    const { lines, push } = setup();
    push('MCU&MAC&AA:BB:CC:DD:');
    expect(lines).toEqual([]);
    jest.runOnlyPendingTimers();
    expect(lines).toEqual(['MCU&MAC&AA:BB:CC:DD:']);
  });

  it('starts a new line when a frame head arrives', () => {
    const { lines, push } = setup();
    push('MCU&MAC&AA:BB:CC:DD:');
    push('MCU&BAT&1');
    expect(lines).toEqual(['MCU&MAC&AA:BB:CC:DD:', 'MCU&BAT&1']);
  });

  it('splits on newlines and on an explicit terminator', () => {
    const newline = setup();
    newline.push('MCU&BAT&1\r\nMCU&FW&2\n');
    expect(newline.lines).toEqual(['MCU&BAT&1', 'MCU&FW&2']);

    const explicit = setup(';');
    explicit.push('MCU&BAT&1;MCU&F');
    explicit.push('W&2;');
    expect(explicit.lines).toEqual(['MCU&BAT&1', 'MCU&FW&2']);
  });
});

describe('BleLineTransport', () => {
  it('connects requesting the MTU and delivers reassembled lines', async () => {
    const ble = createFakeBle();
    const transport = new BleLineTransport(ble.manager, DEVICE_ID, POCKET_BLE_PROFILE);
    const lines: string[] = [];
    transport.onLine((line) => lines.push(line));
    await transport.open();
    expect(ble.state.requestedMtu).toBe(POCKET_BLE_PROFILE.requestMtu);

    ble.notify(POCKET_NOTIFY_UUID, utf8Encode('MCU&DIRS&2026-11-14,'));
    ble.notify(POCKET_NOTIFY_UUID, utf8Encode('2026-11-15'));
    expect(lines).toEqual(['MCU&DIRS&2026-11-14,2026-11-15']);
  });

  it('writes commands as base64, split at the MTU payload size', async () => {
    const ble = createFakeBle();
    const transport = new BleLineTransport(ble.manager, DEVICE_ID, POCKET_BLE_PROFILE);
    await transport.open();
    await transport.send('APP&BAT');
    await transport.send('APP&D&2026-11-14/20261114093000.mp3');
    expect(ble.writes.map((write) => write.text)).toEqual([
      'APP&BAT',
      'APP&D&2026-11-14/202',
      '61114093000.mp3',
    ]);
    expect(ble.writes.every((write) => write.characteristic === POCKET_WRITE_UUID)).toBe(true);
  });

  it('delivers binary notifications and stops monitoring when unsubscribed', async () => {
    const ble = createFakeBle();
    const transport = new BleLineTransport(ble.manager, DEVICE_ID, POCKET_BLE_PROFILE);
    await transport.open();
    const chunks: Uint8Array[] = [];
    const unsubscribe = await transport.onBinary((chunk) => chunks.push(chunk));
    ble.notify(POCKET_AUDIO_NOTIFY_UUID, Uint8Array.from([0xff, 0xfb, 0x90, 0x00]));
    expect(chunks).toEqual([Uint8Array.from([0xff, 0xfb, 0x90, 0x00])]);
    unsubscribe();
    expect(ble.monitors.has(POCKET_AUDIO_NOTIFY_UUID)).toBe(false);
  });

  it('ignores the late cancellation of a replaced binary monitor', async () => {
    const ble = createFakeBle();
    const transport = new BleLineTransport(ble.manager, DEVICE_ID, POCKET_BLE_PROFILE);
    const reasons: (Error | undefined)[] = [];
    transport.onClose((reason) => reasons.push(reason));
    await transport.open();

    const unsubscribeFirst = await transport.onBinary(() => undefined);
    const firstListener = ble.monitors.get(POCKET_AUDIO_NOTIFY_UUID);
    unsubscribeFirst();
    await transport.onBinary(() => undefined);
    // ble-plx reports the cancellation of the first monitor after the second one started.
    firstListener?.(new Error('Operation was cancelled'), null);

    expect(reasons).toEqual([]);
    await expect(transport.send('APP&BAT')).resolves.toBeUndefined();
  });

  it('notifies onClose when the link drops and refuses to send afterwards', async () => {
    const ble = createFakeBle();
    const transport = new BleLineTransport(ble.manager, DEVICE_ID, POCKET_BLE_PROFILE);
    const reasons: (Error | undefined)[] = [];
    transport.onClose((reason) => reasons.push(reason));
    await transport.open();

    ble.state.onDisconnected(new Error('out of range'), null);
    expect(reasons.map((reason) => reason?.message)).toEqual(['out of range']);
    await expect(transport.send('APP&BAT')).rejects.toThrow(/not open/);
  });

  it('cancels the connection on close', async () => {
    const ble = createFakeBle();
    const transport = new BleLineTransport(ble.manager, DEVICE_ID, POCKET_BLE_PROFILE);
    await transport.open();
    await transport.close();
    expect(ble.state.connected).toBe(false);
    expect(ble.monitors.size).toBe(0);
  });
});
