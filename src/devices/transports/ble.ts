import { describeGatt, resolveGattRoles, type GattCharacteristicInfo, type ResolvedGattRoles } from '../ble/gatt-roles';
import type { BleTextProfile } from '../ble/profile';
import {
  ATT_HEADER_BYTES,
  CONNECT_ATTEMPTS,
  CONNECT_RETRY_DELAY_MS,
  DEFAULT_REQUEST_MTU,
  MIN_BLE_MTU,
} from '../constants';
import { base64Decode, base64Encode, utf8Encode } from '../encoding';
import type { BinaryNotifySource, LineTransport } from '../text-protocol/line-transport';
import { LineAssembler } from './line-assembler';

/**
 * Minimal structural view of the `react-native-ble-plx` objects this transport uses.
 * The real `BleManager` satisfies `BleManagerPort`; tests pass a fake. Keeping the dependency
 * structural also keeps the native library out of this module's import graph.
 */
export interface BleSubscriptionPort {
  remove(): void;
}
export interface BleCharacteristicPort {
  /** Base64 payload of the notification. */
  value: string | null;
}
export type BleMonitorListener = (
  error: Error | null,
  characteristic: BleCharacteristicPort | null,
) => void;
export interface BleDevicePort {
  mtu: number;
  discoverAllServicesAndCharacteristics(): Promise<unknown>;
  characteristicsForService(serviceUuid: string): Promise<GattCharacteristicInfo[]>;
  monitorCharacteristicForService(
    serviceUuid: string,
    characteristicUuid: string,
    listener: BleMonitorListener,
  ): BleSubscriptionPort;
  writeCharacteristicWithResponseForService(
    serviceUuid: string,
    characteristicUuid: string,
    valueBase64: string,
  ): Promise<unknown>;
  writeCharacteristicWithoutResponseForService(
    serviceUuid: string,
    characteristicUuid: string,
    valueBase64: string,
  ): Promise<unknown>;
}
export interface BleManagerPort {
  connectToDevice(deviceId: string, options?: { requestMTU?: number }): Promise<BleDevicePort>;
  isDeviceConnected(deviceId: string): Promise<boolean>;
  cancelDeviceConnection(deviceId: string): Promise<unknown>;
  onDeviceDisconnected(
    deviceId: string,
    listener: (error: Error | null, device: unknown) => void,
  ): BleSubscriptionPort;
}

const NOT_OPEN_MESSAGE = 'BLE transport is not open';
const LOG_TAG = '[ble]';

/** Development-only trace of the GATT exchange, to check characteristic roles on real hardware. */
function trace(...args: unknown[]): void {
  if (typeof __DEV__ !== 'undefined' && __DEV__) console.info(LOG_TAG, ...args);
}

/**
 * `LineTransport` over BLE GATT: commands are written to one characteristic, answers arrive as
 * notifications on another and are reassembled into complete lines. An optional third
 * characteristic provides binary notifications (live audio / file contents).
 */
export class BleLineTransport implements LineTransport, BinaryNotifySource {
  private device: BleDevicePort | null = null;
  /** Characteristic roles resolved from the device's real GATT table on `open()`. */
  private roles: ResolvedGattRoles | null = null;
  private subscriptions: BleSubscriptionPort[] = [];
  private binarySubscription: BleSubscriptionPort | null = null;
  private readonly lineListeners = new Set<(line: string) => void>();
  private readonly binaryListeners = new Set<(chunk: Uint8Array) => void>();
  private readonly closeListeners = new Set<(reason?: Error) => void>();
  private readonly assembler: LineAssembler;

  constructor(
    private readonly manager: BleManagerPort,
    private readonly deviceId: string,
    private readonly profile: BleTextProfile,
  ) {
    const { dialect } = profile;
    this.assembler = new LineAssembler({
      frameHead: `${dialect.devicePrefix}${dialect.separator}`,
      terminator: dialect.terminator,
      maxChunkBytes: () => this.maxPayloadBytes(),
      onLine: (line) => this.emitLine(line),
    });
  }

  async open(): Promise<void> {
    if (this.device) return;
    const device = await this.connectWithRetry();
    let roles: ResolvedGattRoles;
    try {
      await device.discoverAllServicesAndCharacteristics();
      // The profile's characteristic roles may be guesses: check them against what the device
      // exposes, otherwise enabling notifications on a non-notifiable characteristic fails.
      const characteristics = await device.characteristicsForService(this.profile.serviceUuid);
      trace('GATT', describeGatt(characteristics));
      roles = resolveGattRoles(this.profile, characteristics);
      trace('roles', JSON.stringify(roles), 'mtu', device.mtu);
    } catch (error) {
      await this.manager.cancelDeviceConnection(this.deviceId);
      throw error;
    }
    this.device = device;
    this.roles = roles;
    this.subscriptions = [
      device.monitorCharacteristicForService(
        this.profile.serviceUuid,
        roles.notifyUuid,
        (error, characteristic) => this.handleNotification(error, characteristic),
      ),
      this.manager.onDeviceDisconnected(this.deviceId, (error) =>
        this.handleLinkLost(error ?? undefined),
      ),
    ];
  }

  /**
   * Android often fails the first link attempt right after a scan (HCI status 0x3e, "connection
   * failed to be established", reported by ble-plx as a cancelled operation): retry a few times.
   */
  private async connectWithRetry(): Promise<BleDevicePort> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.manager.connectToDevice(this.deviceId, {
          requestMTU: this.profile.requestMtu ?? DEFAULT_REQUEST_MTU,
        });
      } catch (error) {
        if (attempt >= CONNECT_ATTEMPTS) throw error;
        trace('connect attempt', attempt, 'failed, retrying', error);
        await new Promise((resolve) => setTimeout(resolve, CONNECT_RETRY_DELAY_MS));
      }
    }
  }

  async close(): Promise<void> {
    if (!this.device) return;
    this.teardown();
    if (await this.manager.isDeviceConnected(this.deviceId)) {
      await this.manager.cancelDeviceConnection(this.deviceId);
    }
  }

  async send(line: string): Promise<void> {
    const device = this.requireDevice();
    const bytes = utf8Encode(line);
    const chunkSize = this.maxPayloadBytes();
    // A command normally fits in one write ("exactly one protocol frame"); longer lines are
    // split at the MTU boundary and written in order.
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      await this.write(device, base64Encode(bytes.slice(offset, offset + chunkSize)));
    }
  }

  onLine(cb: (line: string) => void): () => void {
    this.lineListeners.add(cb);
    return () => {
      this.lineListeners.delete(cb);
    };
  }

  onClose(cb: (reason?: Error) => void): () => void {
    this.closeListeners.add(cb);
    return () => {
      this.closeListeners.delete(cb);
    };
  }

  async onBinary(cb: (chunk: Uint8Array) => void): Promise<() => void> {
    const device = this.requireDevice();
    const { serviceUuid } = this.profile;
    const audioNotifyUuid = this.roles?.audioNotifyUuid;
    if (!audioNotifyUuid) throw new Error('This BLE profile has no binary notify characteristic');
    this.binaryListeners.add(cb);
    if (!this.binarySubscription) {
      // Each monitor only acts while it is the current one: cancelling it reports a late
      // "Operation was cancelled" error that must not be mistaken for a lost link, even when a
      // new monitor was started in the meantime.
      let subscription: BleSubscriptionPort | null = null;
      subscription = device.monitorCharacteristicForService(
        serviceUuid,
        audioNotifyUuid,
        (error, characteristic) => {
          if (subscription === null || subscription !== this.binarySubscription) return;
          this.handleBinaryNotification(error, characteristic);
        },
      );
      this.binarySubscription = subscription;
    }
    return () => {
      this.binaryListeners.delete(cb);
      if (this.binaryListeners.size === 0) this.stopBinaryMonitor();
    };
  }

  private requireDevice(): BleDevicePort {
    if (!this.device) throw new Error(NOT_OPEN_MESSAGE);
    return this.device;
  }

  private requireRoles(): ResolvedGattRoles {
    if (!this.roles) throw new Error(NOT_OPEN_MESSAGE);
    return this.roles;
  }

  private maxPayloadBytes(): number {
    const mtu = this.device && this.device.mtu >= MIN_BLE_MTU ? this.device.mtu : MIN_BLE_MTU;
    return mtu - ATT_HEADER_BYTES;
  }

  private write(device: BleDevicePort, valueBase64: string): Promise<unknown> {
    const { serviceUuid } = this.profile;
    const { writeUuid, writeWithResponse } = this.requireRoles();
    return writeWithResponse
      ? device.writeCharacteristicWithResponseForService(serviceUuid, writeUuid, valueBase64)
      : device.writeCharacteristicWithoutResponseForService(serviceUuid, writeUuid, valueBase64);
  }

  private handleNotification(error: Error | null, characteristic: BleCharacteristicPort | null): void {
    if (!this.device) return; // late callback after close(): the monitor was cancelled by us
    if (error) {
      this.handleLinkLost(error);
      return;
    }
    if (characteristic?.value) this.assembler.push(base64Decode(characteristic.value));
  }

  private handleBinaryNotification(
    error: Error | null,
    characteristic: BleCharacteristicPort | null,
  ): void {
    if (!this.device) return; // cancelled by us
    if (error) {
      this.handleLinkLost(error);
      return;
    }
    if (!characteristic?.value) return;
    const chunk = base64Decode(characteristic.value);
    for (const cb of [...this.binaryListeners]) cb(chunk);
  }

  private emitLine(line: string): void {
    for (const cb of [...this.lineListeners]) cb(line);
  }

  private stopBinaryMonitor(): void {
    const subscription = this.binarySubscription;
    this.binarySubscription = null;
    subscription?.remove();
  }

  private handleLinkLost(reason?: Error): void {
    if (!this.device) return;
    this.teardown();
    for (const cb of [...this.closeListeners]) cb(reason);
  }

  /** Marks the transport closed first so cancellation callbacks are ignored, then unsubscribes. */
  private teardown(): void {
    this.device = null;
    this.roles = null;
    const subscriptions = this.subscriptions;
    this.subscriptions = [];
    this.stopBinaryMonitor();
    this.binaryListeners.clear();
    for (const subscription of subscriptions) subscription.remove();
    this.assembler.reset();
  }
}
