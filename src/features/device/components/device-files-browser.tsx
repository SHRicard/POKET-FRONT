import { RefreshCw } from '@/shared/icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { DeviceFile } from '@/devices';
import { formatBytes, formatTime } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { IconSize, Spacing, useTheme } from '@/shared/theme';
import { Card, Chip, IconButton, ThemedText, type ChipTone } from '@/shared/ui';

import { useDeviceFiles, type DeviceFileState } from '../hooks/use-device-files';

interface DeviceFilesBrowserProps {
  deviceId: string;
  /** Changes whenever the device content may have changed (sync finished, recording saved). */
  reloadToken: unknown;
}

const STATE_TONES: Record<DeviceFileState, ChipTone> = {
  on_device: 'neutral',
  imported: 'accent',
  in_cloud: 'success',
};

function FileRow({ file, state }: { file: DeviceFile; state: DeviceFileState }) {
  const details = file.recordedAt
    ? `${formatTime(file.recordedAt)} · ${formatBytes(file.sizeBytes)}`
    : formatBytes(file.sizeBytes);
  return (
    <View style={styles.file}>
      <View style={styles.fileTexts}>
        <ThemedText type="small" numberOfLines={1}>
          {file.name}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {details}
        </ThemedText>
      </View>
      <Chip label={strings.device.fileStates[state]} tone={STATE_TONES[state]} />
    </View>
  );
}

/** Files stored on the connected device, grouped by day folder, with their import state. */
export function DeviceFilesBrowser({ deviceId, reloadToken }: DeviceFilesBrowserProps) {
  const theme = useTheme();
  const files = useDeviceFiles(deviceId, reloadToken);
  const isEmpty = !files.isLoading && !files.error && files.folders.every((folder) => folder.files.length === 0);

  return (
    <Card>
      <View style={styles.header}>
        <ThemedText type="smallBold" style={styles.title} accessibilityRole="header">
          {strings.device.files}
        </ThemedText>
        {files.isLoading ? (
          <ActivityIndicator color={theme.accent} />
        ) : (
          <IconButton
            icon={RefreshCw}
            size={IconSize.medium}
            color="textSecondary"
            accessibilityLabel={strings.device.refreshStatus}
            onPress={files.reload}
          />
        )}
      </View>
      {files.error && (
        <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
          {files.error}
        </ThemedText>
      )}
      {isEmpty && (
        <ThemedText type="small" themeColor="textSecondary">
          {strings.device.filesEmpty}
        </ThemedText>
      )}
      {files.folders
        .filter((folder) => folder.files.length > 0)
        .map((folder) => (
          <View key={folder.name} style={styles.folder}>
            <ThemedText type="caption" themeColor="textSecondary">
              {folder.name}
            </ThemedText>
            {folder.files.map((file) => (
              <FileRow key={file.name} file={file} state={files.stateOf(file)} />
            ))}
          </View>
        ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
  folder: { gap: Spacing.one, marginTop: Spacing.two },
  file: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  fileTexts: { flex: 1 },
});
