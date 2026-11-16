import type { BleTextProfile } from './profile';

/** Properties of a discovered GATT characteristic (structural subset of ble-plx `Characteristic`). */
export interface GattCharacteristicInfo {
  uuid: string;
  isNotifiable: boolean;
  isIndicatable: boolean;
  isWritableWithResponse: boolean;
  isWritableWithoutResponse: boolean;
}

/** Characteristic roles actually used on a connected device. */
export interface ResolvedGattRoles {
  writeUuid: string;
  writeWithResponse: boolean;
  notifyUuid: string;
  /** Undefined when the service has no spare notifiable characteristic (no live audio). */
  audioNotifyUuid?: string;
}

const BLUETOOTH_BASE_UUID_SUFFIX = '-0000-1000-8000-00805f9b34fb';
const SHORT_UUID_LENGTH = 4;

/** Lower-cases a UUID and expands 16-bit short forms to the Bluetooth base UUID. */
export function normalizeUuid(uuid: string): string {
  const lower = uuid.toLowerCase();
  return lower.length === SHORT_UUID_LENGTH ? `0000${lower}${BLUETOOTH_BASE_UUID_SUFFIX}` : lower;
}

const canNotify = (c: GattCharacteristicInfo) => c.isNotifiable || c.isIndicatable;
const canWrite = (c: GattCharacteristicInfo) =>
  c.isWritableWithResponse || c.isWritableWithoutResponse;

/** Human-readable GATT table, e.g. `001120a1… [write, writeNoResp]`, for error messages. */
export function describeGatt(characteristics: GattCharacteristicInfo[]): string {
  if (characteristics.length === 0) return '(no characteristics)';
  return characteristics
    .map((c) => {
      const props = [
        c.isWritableWithResponse && 'write',
        c.isWritableWithoutResponse && 'writeNoResp',
        c.isNotifiable && 'notify',
        c.isIndicatable && 'indicate',
      ].filter(Boolean);
      return `${normalizeUuid(c.uuid)} [${props.join(', ') || 'read-only'}]`;
    })
    .join('; ');
}

/**
 * Maps the profile's characteristic roles onto what the device really exposes. A configured UUID
 * is kept when it exists with the needed properties; otherwise the first suitable characteristic
 * of the service is used, so a wrong guess in the profile does not break the link.
 * Throws when the service has no writable or no notifiable characteristic.
 */
export function resolveGattRoles(
  profile: BleTextProfile,
  characteristics: GattCharacteristicInfo[],
): ResolvedGattRoles {
  const byUuid = new Map(characteristics.map((c) => [normalizeUuid(c.uuid), c]));
  const pick = (
    preferred: string | undefined,
    accepts: (c: GattCharacteristicInfo) => boolean,
    exclude: (string | undefined)[] = [],
  ): GattCharacteristicInfo | undefined => {
    const configured = preferred ? byUuid.get(normalizeUuid(preferred)) : undefined;
    if (configured && accepts(configured)) return configured;
    const excluded = new Set(exclude.filter((u): u is string => !!u).map(normalizeUuid));
    return characteristics.find((c) => accepts(c) && !excluded.has(normalizeUuid(c.uuid)));
  };

  const write = pick(profile.writeUuid, canWrite);
  // Commands get a notifiable characteristic; leave the configured audio one free when possible.
  const notify =
    pick(profile.notifyUuid, canNotify, [profile.audioNotifyUuid]) ?? pick(undefined, canNotify);
  if (!write || !notify) {
    throw new Error(
      `BLE service ${profile.serviceUuid} has no ${write ? 'notifiable' : 'writable'} characteristic: ${describeGatt(characteristics)}`,
    );
  }
  const notifyUuid = normalizeUuid(notify.uuid);
  const audio = profile.audioNotifyUuid
    ? pick(profile.audioNotifyUuid, (c) => canNotify(c) && normalizeUuid(c.uuid) !== notifyUuid)
    : undefined;

  const wantsResponse = profile.writeWithResponse ?? true;
  return {
    writeUuid: normalizeUuid(write.uuid),
    writeWithResponse: wantsResponse
      ? write.isWritableWithResponse
      : !write.isWritableWithoutResponse,
    notifyUuid,
    audioNotifyUuid: audio ? normalizeUuid(audio.uuid) : undefined,
  };
}
