import {
  DEFAULT_REQUEST_MTU,
  POCKET_AUDIO_NOTIFY_UUID,
  POCKET_NOTIFY_UUID,
  POCKET_SERVICE_UUID,
  POCKET_SESSION_KEY,
  POCKET_SPACE_UNIT_BYTES,
  POCKET_WRITE_UUID,
} from '../constants';
import { createDialect, type TextDialect } from '../text-protocol/dialect';

/**
 * Everything needed to talk the text protocol to a BLE recorder. Plain data, so a generic profile
 * can be edited in Settings and stored as JSON.
 */
export interface BleTextProfile {
  serviceUuid: string;
  /** Characteristic the app writes commands to. */
  writeUuid: string;
  /** Characteristic that notifies command answers. */
  notifyUuid: string;
  /** Optional characteristic that notifies binary data (live audio / file contents). */
  audioNotifyUuid?: string;
  dialect: TextDialect;
  /** MTU requested on connect (default 247). */
  requestMtu?: number;
  /** Write commands with response (default true). */
  writeWithResponse?: boolean;
  /** Key sent with the session handshake right after connecting (none: no handshake). */
  sessionKey?: string;
}

/** Pocket profile. UUIDs, handshake and command framing [observed] on real hardware. */
export const POCKET_BLE_PROFILE: BleTextProfile = {
  serviceUuid: POCKET_SERVICE_UUID,
  writeUuid: POCKET_WRITE_UUID,
  notifyUuid: POCKET_NOTIFY_UUID,
  audioNotifyUuid: POCKET_AUDIO_NOTIFY_UUID,
  dialect: createDialect({
    commands: {
      // `MCU&F&<folder>&<name>&<seconds>` per file, closed by `MCU&LIST&<count>` [observed].
      listFiles: { responses: ['F'], terminators: ['LIST'] },
    },
    formats: {
      spaceUnitBytes: POCKET_SPACE_UNIT_BYTES,
      fileFrameFields: ['folder', 'name', 'durationSec'],
      // `APP&D&<folder>&<name>` -> `MCU&D` [observed].
      pathSeparator: '&',
    },
  }),
  requestMtu: DEFAULT_REQUEST_MTU,
  writeWithResponse: true,
  sessionKey: POCKET_SESSION_KEY,
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHORT_UUID_PATTERN = /^[0-9a-f]{4}$/i;

function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value) || SHORT_UUID_PATTERN.test(value);
}

/** Validates a (possibly user-edited) profile. Throws with a readable message when invalid. */
export function assertValidBleProfile(profile: BleTextProfile): void {
  const required: [string, string][] = [
    ['serviceUuid', profile.serviceUuid],
    ['writeUuid', profile.writeUuid],
    ['notifyUuid', profile.notifyUuid],
  ];
  for (const [field, value] of required) {
    if (!isUuid(value)) throw new Error(`BLE profile: "${field}" is not a valid UUID (${value})`);
  }
  if (profile.audioNotifyUuid !== undefined && !isUuid(profile.audioNotifyUuid)) {
    throw new Error(`BLE profile: "audioNotifyUuid" is not a valid UUID (${profile.audioNotifyUuid})`);
  }
}
