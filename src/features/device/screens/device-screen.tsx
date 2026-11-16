import { Plus, ShieldCheck } from '@/shared/icons';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { AdapterConfig } from '@/devices';
import { useGetSettingsQuery } from '@/features/settings';
import { getErrorMessage } from '@/shared/api';
import { confirm, notify } from '@/shared/lib/confirm';
import { reportError } from '@/shared/lib/report-error';
import { useAppSelector } from '@/shared/store';
import { strings } from '@/shared/strings';
import { IconSize, Spacing, useTheme } from '@/shared/theme';
import {
  Button,
  Card,
  ErrorState,
  IconButton,
  LoadingState,
  Screen,
  SectionHeader,
  ThemedText,
} from '@/shared/ui';
import type { Device } from '@/shared/types/api';

import { useListDevicesQuery } from '../api/devices-api';
import { AddDeviceSheet } from '../components/add-device-sheet';
import { ConnectedDevicePanel } from '../components/connected-device-panel';
import { DeviceFilesBrowser } from '../components/device-files-browser';
import { DeviceOnboarding } from '../components/device-onboarding';
import { LinkedDeviceRow } from '../components/linked-device-row';
import { selectDeviceConnection } from '../model/connection-slice';
import { connectLinkedDevice, linkAndConnectDevice, unlinkDevice } from '../services/device-session';

/** Opened from Ajustes with a native header (title + back), so only the side and bottom edges. */
const SCREEN_EDGES = ['left', 'right', 'bottom'] as const;

/** "Dispositivo" screen: linked recorders, connection state, controls, files and sync. */
export function DeviceScreen() {
  const theme = useTheme();
  const { data: devices, error, isLoading, refetch } = useListDevicesQuery();
  const { data: settings } = useGetSettingsQuery();
  const connection = useAppSelector(selectDeviceConnection);
  const [isAddOpen, setAddOpen] = useState(false);

  const connectedDevice =
    connection.phase === 'connected'
      ? devices?.find((device) => device.id === connection.deviceId)
      : undefined;
  const isLinkingNewDevice = connection.phase === 'connecting' && connection.deviceId === null;
  const hasDevices = (devices?.length ?? 0) > 0;
  const showOnboarding = devices !== undefined && !hasDevices && !isLinkingNewDevice;
  const openAdd = () => setAddOpen(true);

  const addDevice = (config: AdapterConfig, name?: string | null) => void linkAndConnectDevice(config, name);

  const unlink = async (device: Device) => {
    const accepted = await confirm({
      title: `${strings.device.unlink}: ${device.name}`,
      message: strings.device.unlinkConfirm,
      confirmLabel: strings.device.unlink,
      destructive: true,
    });
    if (!accepted) return;
    try {
      await unlinkDevice(device);
    } catch (unlinkError) {
      reportError('device.unlink', unlinkError);
      notify(strings.errors.actionFailed, getErrorMessage(unlinkError));
    }
  };

  const phaseOf = (device: Device) => (device.id === connection.deviceId ? connection.phase : 'disconnected');

  const renderDevices = () => {
    if (isLoading) return <LoadingState />;
    if (!devices) return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;
    return devices.map((device) => (
      <LinkedDeviceRow
        key={device.id}
        device={device}
        phase={phaseOf(device)}
        onConnect={(target) => void connectLinkedDevice(target)}
        onUnlink={(target) => void unlink(target)}
      />
    ));
  };

  return (
    <Screen edges={SCREEN_EDGES}>
      <Stack.Screen
        options={{
          headerRight: hasDevices
            ? () => (
                <IconButton
                  icon={Plus}
                  color="accent"
                  accessibilityLabel={strings.device.addDevice}
                  onPress={openAdd}
                />
              )
            : undefined,
        }}
      />
      <ScrollView contentContainerStyle={styles.content} alwaysBounceVertical={false}>
        {settings?.privacy_mode && (
          <Card style={styles.banner}>
            <ShieldCheck color={theme.warning} size={IconSize.medium} />
            <ThemedText type="small" style={styles.bannerText}>
              {strings.device.privacyBanner}
            </ThemedText>
          </Card>
        )}

        {connection.phase !== 'connected' && connection.errorMessage && (
          <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
            {`${strings.device.connectFailed}: ${connection.errorMessage}`}
          </ThemedText>
        )}
        {isLinkingNewDevice && <LoadingState message={strings.device.connecting} />}

        {connectedDevice && connection.capabilities && (
          <>
            <ConnectedDevicePanel
              device={connectedDevice}
              capabilities={connection.capabilities}
              status={connection.status}
              errorMessage={connection.errorMessage}
              isSyncing={connection.isSyncing}
              syncProgress={connection.syncProgress}
              lastSyncResult={connection.lastSyncResult}
            />
            {connection.capabilities.listFiles ? (
              <DeviceFilesBrowser
                deviceId={connectedDevice.id}
                reloadToken={`${connection.isSyncing}|${connection.status?.recording}`}
              />
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                {strings.device.filesUnsupported}
              </ThemedText>
            )}
          </>
        )}

        {showOnboarding ? (
          <DeviceOnboarding onAdd={openAdd} onTryDemo={() => addDevice({ kind: 'simulator' })} />
        ) : (
          <>
            <View>
              <SectionHeader title={strings.device.linkedDevices} />
              <View style={styles.devices}>{renderDevices()}</View>
            </View>
            {hasDevices && (
              <Button label={strings.device.addDevice} icon={Plus} variant="secondary" onPress={openAdd} />
            )}
          </>
        )}
      </ScrollView>

      <AddDeviceSheet visible={isAddOpen} onPick={addDevice} onClose={() => setAddOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: Spacing.three,
    gap: Spacing.four,
    paddingBottom: Spacing.five,
  },
  banner: { flexDirection: 'row', alignItems: 'center' },
  bannerText: { flex: 1 },
  devices: { gap: Spacing.two },
});
