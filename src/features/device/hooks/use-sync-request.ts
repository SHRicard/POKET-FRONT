import { useState } from 'react';

import { useGetSettingsQuery, useUpdateSettingsMutation } from '@/features/settings';
import { getErrorMessage } from '@/shared/api';
import { notify } from '@/shared/lib/confirm';
import { strings } from '@/shared/strings';

import { syncActiveDevice } from '../services/device-session';

/** What to do with a device file once it is safe in the cloud. */
export type AfterSyncChoice = 'keep' | 'delete';

/**
 * Manual sync that first asks, only once, whether synced files stay on the device. The answer is
 * stored in the user's settings (`delete_after_sync`) and can be changed later in Settings.
 * Devices that cannot delete files never ask.
 */
export function useSyncRequest() {
  const { data: settings } = useGetSettingsQuery();
  const [updateSettings] = useUpdateSettingsMutation();
  const [isAsking, setIsAsking] = useState(false);

  /**
   * `canDelete`: whether the connected device can delete files (`capabilities().delete`).
   * Resolves true once a sync ran, false when the question was shown instead.
   */
  const requestSync = async (canDelete: boolean): Promise<boolean> => {
    const unanswered = settings !== undefined && settings.delete_after_sync == null;
    if (canDelete && unanswered) {
      setIsAsking(true);
      return false;
    }
    await syncActiveDevice({ manual: true });
    return true;
  };

  /** Stores the answer, then syncs. Resolves true once the sync ran. */
  const answer = async (choice: AfterSyncChoice): Promise<boolean> => {
    const result = await updateSettings({ delete_after_sync: choice === 'delete' });
    if (result.error) {
      notify(strings.settings.saveFailed, getErrorMessage(result.error));
      return false;
    }
    await syncActiveDevice({ manual: true });
    return true;
  };

  return { requestSync, isAsking, closeQuestion: () => setIsAsking(false), answer };
}
