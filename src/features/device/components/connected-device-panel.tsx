import { Circle, CloudUpload, Pause, Play, RefreshCw, Square, Unplug } from '@/shared/icons';
import { StyleSheet, View } from 'react-native';

import type { Capabilities, DeviceStatus } from '@/devices';
import { formatBytes, formatPercent } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { Button, Card, Chip, OptionSheet, ProgressBar, ThemedText } from '@/shared/ui';
import type { Device } from '@/shared/types/api';

import { useSyncRequest } from '../hooks/use-sync-request';
import { getAfterSyncOptions } from '../model/after-sync-options';
import type { SyncProgressSummary, SyncResultSummary } from '../model/connection-slice';
import { syncResultLabel } from '../model/sync-labels';
import { disconnectActiveDevice, refreshDeviceStatus, sendRecordingCommand } from '../services/device-session';

interface ConnectedDevicePanelProps {
  device: Device;
  capabilities: Capabilities;
  status: DeviceStatus | null;
  errorMessage: string | null;
  isSyncing: boolean;
  syncProgress: SyncProgressSummary | null;
  lastSyncResult: SyncResultSummary | null;
}

const PERCENT = 100;


function StatusLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statusLine}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.statusLabel}>
        {label}
      </ThemedText>
      <ThemedText type="small">{value}</ThemedText>
    </View>
  );
}

function batteryLabel(status: DeviceStatus): string {
  if (status.batteryPct === undefined) return strings.common.unknownValue;
  const percent = formatPercent(status.batteryPct / PERCENT);
  return status.charging ? `${percent} (${strings.device.charging})` : percent;
}

function storageLabel(status: DeviceStatus): string {
  if (status.freeBytes === undefined || status.totalBytes === undefined) return strings.common.unknownValue;
  return strings.device.storageValue(formatBytes(status.freeBytes), formatBytes(status.totalBytes));
}

function syncProgressLabel(progress: SyncProgressSummary | null): string {
  if (!progress || progress.phase === 'listing' || progress.total === 0) return strings.device.syncListing;
  return strings.device.syncProgress(Math.max(1, progress.current), progress.total);
}


/** Recording controls: each button exists only if the device declares the capability. */
function RecordingControls({ capabilities, status }: Pick<ConnectedDevicePanelProps, 'capabilities' | 'status'>) {
  if (!capabilities.recordControl) return null;
  const recState = status?.recording ?? 'unknown';
  const isBusy = recState === 'recording' || recState === 'paused';

  return (
    <View style={styles.controls}>
      {isBusy ? (
        <Button
          label={strings.device.stopRecording}
          icon={Square}
          variant="danger"
          compact
          onPress={() => void sendRecordingCommand('stop')}
        />
      ) : (
        <Button
          label={strings.device.startRecording}
          icon={Circle}
          variant="secondary"
          compact
          onPress={() => void sendRecordingCommand('start')}
        />
      )}
      {capabilities.pauseResume && recState === 'recording' && (
        <Button
          label={strings.device.pauseRecording}
          icon={Pause}
          variant="secondary"
          compact
          onPress={() => void sendRecordingCommand('pause')}
        />
      )}
      {capabilities.pauseResume && recState === 'paused' && (
        <Button
          label={strings.device.resumeRecording}
          icon={Play}
          variant="secondary"
          compact
          onPress={() => void sendRecordingCommand('resume')}
        />
      )}
    </View>
  );
}

/** State and controls of the connected device, driven only by its `capabilities`. */
export function ConnectedDevicePanel({
  device,
  capabilities,
  status,
  errorMessage,
  isSyncing,
  syncProgress,
  lastSyncResult,
}: ConnectedDevicePanelProps) {
  const canSync = capabilities.listFiles && capabilities.download;
  const syncRequest = useSyncRequest();
  const syncFraction = syncProgress && syncProgress.total > 0 ? syncProgress.current / syncProgress.total : 0;

  return (
    <Card>
      <View style={styles.header}>
        <ThemedText type="heading" style={styles.name} numberOfLines={1}>
          {device.name}
        </ThemedText>
        <Chip label={strings.device.connected} tone="success" />
      </View>

      {status && (
        <View style={styles.status}>
          {capabilities.battery && <StatusLine label={strings.device.battery} value={batteryLabel(status)} />}
          {capabilities.storageInfo && (
            <StatusLine label={strings.device.storage} value={storageLabel(status)} />
          )}
          <StatusLine
            label={strings.device.recordingState}
            value={strings.device.recStates[status.recording]}
          />
        </View>
      )}

      <RecordingControls capabilities={capabilities} status={status} />

      {canSync && (
        <View style={styles.sync}>
          <Button
            label={isSyncing ? syncProgressLabel(syncProgress) : strings.device.sync}
            icon={CloudUpload}
            loading={isSyncing}
            onPress={() => void syncRequest.requestSync(capabilities.delete)}
          />
          {isSyncing && (
            <ProgressBar progress={syncFraction} accessibilityLabel={syncProgressLabel(syncProgress)} />
          )}
          {!isSyncing && lastSyncResult && (
            <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
              {syncResultLabel(lastSyncResult)}
            </ThemedText>
          )}
        </View>
      )}

      {errorMessage && (
        <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
          {errorMessage}
        </ThemedText>
      )}

      <View style={styles.controls}>
        <Button
          label={strings.device.refreshStatus}
          icon={RefreshCw}
          variant="ghost"
          compact
          onPress={() => void refreshDeviceStatus()}
        />
        <Button
          label={strings.device.disconnect}
          icon={Unplug}
          variant="ghost"
          compact
          onPress={() => void disconnectActiveDevice()}
        />
      </View>

      <OptionSheet
        visible={syncRequest.isAsking}
        title={strings.device.afterSyncTitle}
        options={getAfterSyncOptions()}
        onSelect={(choice) => void syncRequest.answer(choice)}
        onClose={syncRequest.closeQuestion}
      />
    </Card>
  );
}

const STATUS_LABEL_WIDTH = 132;

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  name: { flex: 1 },
  status: { gap: Spacing.one },
  statusLine: { flexDirection: 'row', gap: Spacing.two },
  statusLabel: { width: STATUS_LABEL_WIDTH },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  sync: { gap: Spacing.two },
});
