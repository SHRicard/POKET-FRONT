import { describe, expect, it } from '@jest/globals';

import { POCKET_AUDIO_NOTIFY_UUID, POCKET_NOTIFY_UUID, POCKET_WRITE_UUID } from '../constants';
import { normalizeUuid, resolveGattRoles, type GattCharacteristicInfo } from './gatt-roles';
import { POCKET_BLE_PROFILE } from './profile';

const NONE = {
  isNotifiable: false,
  isIndicatable: false,
  isWritableWithResponse: false,
  isWritableWithoutResponse: false,
};
const char = (uuid: string, props: Partial<typeof NONE>): GattCharacteristicInfo => ({
  uuid,
  ...NONE,
  ...props,
});
const OTHER_UUID = '001120a4-2233-4455-6677-889912345678';

describe('resolveGattRoles', () => {
  it('keeps the configured roles when the device supports them', () => {
    const roles = resolveGattRoles(POCKET_BLE_PROFILE, [
      char(POCKET_WRITE_UUID, { isWritableWithResponse: true }),
      char(POCKET_NOTIFY_UUID, { isNotifiable: true }),
      char(POCKET_AUDIO_NOTIFY_UUID, { isNotifiable: true }),
    ]);
    expect(roles).toEqual({
      writeUuid: POCKET_WRITE_UUID,
      writeWithResponse: true,
      notifyUuid: POCKET_NOTIFY_UUID,
      audioNotifyUuid: POCKET_AUDIO_NOTIFY_UUID,
    });
  });

  it('falls back to a notifiable characteristic when the configured one cannot notify', () => {
    const roles = resolveGattRoles(POCKET_BLE_PROFILE, [
      char(POCKET_WRITE_UUID, { isWritableWithResponse: true }),
      char(POCKET_NOTIFY_UUID, { isWritableWithoutResponse: true }),
      char(OTHER_UUID, { isIndicatable: true }),
      char(POCKET_AUDIO_NOTIFY_UUID, { isNotifiable: true }),
    ]);
    expect(roles.notifyUuid).toBe(OTHER_UUID);
    expect(roles.audioNotifyUuid).toBe(POCKET_AUDIO_NOTIFY_UUID);
  });

  it('uses the only notifiable characteristic for commands and drops live audio', () => {
    const roles = resolveGattRoles(POCKET_BLE_PROFILE, [
      char(POCKET_WRITE_UUID, { isWritableWithResponse: true }),
      char(POCKET_AUDIO_NOTIFY_UUID, { isNotifiable: true }),
    ]);
    expect(roles.notifyUuid).toBe(POCKET_AUDIO_NOTIFY_UUID);
    expect(roles.audioNotifyUuid).toBeUndefined();
  });

  it('writes without response when that is all the characteristic supports', () => {
    const roles = resolveGattRoles(POCKET_BLE_PROFILE, [
      char(POCKET_WRITE_UUID.toUpperCase(), { isWritableWithoutResponse: true }),
      char(POCKET_NOTIFY_UUID, { isNotifiable: true }),
    ]);
    expect(roles.writeUuid).toBe(POCKET_WRITE_UUID);
    expect(roles.writeWithResponse).toBe(false);
  });

  it('throws with the GATT table when nothing can notify', () => {
    expect(() =>
      resolveGattRoles(POCKET_BLE_PROFILE, [char(POCKET_WRITE_UUID, { isWritableWithResponse: true })]),
    ).toThrow(`no notifiable characteristic: ${POCKET_WRITE_UUID} [write]`);
  });
});

describe('normalizeUuid', () => {
  it('expands 16-bit UUIDs', () => {
    expect(normalizeUuid('FFE1')).toBe('0000ffe1-0000-1000-8000-00805f9b34fb');
  });
});
