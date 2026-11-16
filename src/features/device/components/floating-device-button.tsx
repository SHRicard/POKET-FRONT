import { router } from 'expo-router';
import { ActivityIndicator } from 'react-native';

import { RECORD_BUTTON_LIFT } from '@/features/recordings';
import { RadioReceiver } from '@/shared/icons';
import { notify } from '@/shared/lib/confirm';
import { store, useAppSelector } from '@/shared/store';
import { strings } from '@/shared/strings';
import { useTheme } from '@/shared/theme';
import { DraggableFloatingButton, OptionSheet, SpotlightIds } from '@/shared/ui';
import type { Device } from '@/shared/types/api';

import { useListDevicesQuery } from '../api/devices-api';
import { useSyncRequest } from '../hooks/use-sync-request';
import { adapterConfigFor } from '../model/adapter-config';
import { getAfterSyncOptions } from '../model/after-sync-options';
import { selectDeviceConnection } from '../model/connection-slice';
import { syncResultLabel } from '../model/sync-labels';
import { connectLinkedDevice } from '../services/device-session';

const ICON_SIZE = 26;
/** Starts where the record button would be. */
const DEVICE_BUTTON_LIFT = RECORD_BUTTON_LIFT;
// PHONE-MIC (hidden): with the record button back, start stacked above it instead:
// const DEVICE_BUTTON_LIFT = RECORD_BUTTON_LIFT + FLOATING_BUTTON_SIZE + Spacing.three;

/** The linked device the button acts on: the connected one, else the first this phone can reach. */
function pickDevice(devices: readonly Device[] | undefined, connectedId: string | null): Device | undefined {
  return devices?.find((device) => device.id === connectedId) ?? devices?.find((device) => adapterConfigFor(device));
}

/**
 * One-tap device button over every tab, next to the record button: connects to the linked
 * recorder when needed and syncs its new recordings. Hidden while no reachable device is linked.
 */
export function FloatingDeviceButton() {
  const theme = useTheme();
  const { data: devices } = useListDevicesQuery();
  const connection = useAppSelector(selectDeviceConnection);
  const syncRequest = useSyncRequest();

  const device = pickDevice(devices, connection.deviceId);
  const isConnected = connection.phase === 'connected' && connection.deviceId === device?.id;
  const isBusy = connection.phase === 'connecting' || connection.isSyncing;

  if (!device) return null;

  /** Reports the outcome of a sync this button started (the device panel shows it inline). */
  const reportResult = (synced: boolean) => {
    if (!synced) return;
    const { lastSyncResult, errorMessage } = selectDeviceConnection(store.getState());
    if (lastSyncResult) notify(syncResultLabel(lastSyncResult));
    else if (errorMessage) notify(strings.errors.actionFailed, errorMessage);
  };

  const press = async () => {
    if (isBusy) {
      router.push('/device');
      return;
    }
    if (!isConnected) {
      await connectLinkedDevice(device);
      const after = selectDeviceConnection(store.getState());
      if (after.phase !== 'connected') {
        notify(strings.device.connectFailed, after.errorMessage ?? undefined);
        return;
      }
    }
    const canDelete = selectDeviceConnection(store.getState()).capabilities?.delete ?? false;
    reportResult(await syncRequest.requestSync(canDelete));
  };

  const label = isBusy
    ? strings.device.fabBusy
    : isConnected
      ? strings.device.fabSync
      : strings.device.fabConnectAndSync;
  const stateColor = isConnected ? theme.success : theme.textSecondary;

  return (
    <>
      <DraggableFloatingButton
        spotlightId={SpotlightIds.deviceSyncButton}
        accessibilityLabel={label}
        accessibilityHint={strings.device.fabHint}
        onPress={() => void press()}
        backgroundColor={theme.background}
        borderColor={isBusy ? theme.accent : stateColor}
        initialLift={DEVICE_BUTTON_LIFT}>
        {isBusy ? (
          <ActivityIndicator color={theme.accent} />
        ) : (
          <RadioReceiver color={stateColor} size={ICON_SIZE} />
        )}
      </DraggableFloatingButton>
      <OptionSheet
        visible={syncRequest.isAsking}
        title={strings.device.afterSyncTitle}
        options={getAfterSyncOptions()}
        onSelect={(choice) => void syncRequest.answer(choice).then(reportResult)}
        onClose={syncRequest.closeQuestion}
      />
    </>
  );
}
