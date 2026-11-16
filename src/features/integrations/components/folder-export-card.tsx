import { Pressable, StyleSheet, View } from 'react-native';

import { ExternalLink, FolderOpen, ShieldCheck, type LucideIcon } from '@/shared/icons';
import { strings } from '@/shared/strings';
import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { Button, SwitchRow, ThemedText } from '@/shared/ui';
import type { FolderExportOverview } from '@/shared/types/api';

import { ExportStatus } from './export-status';
import { ProviderHeader } from './provider-header';

interface FolderExportCardProps {
  name: string;
  icon: LucideIcon;
  description: string;
  /** What the app can see in the user's drive, when it is worth saying. */
  privacyNote?: string;
  overview: FolderExportOverview;
  isConnecting: boolean;
  onConnect: () => void;
  onOpenFolder: (url: string) => void;
  onAutoExportChange: (value: boolean) => void;
  onDisconnect: () => void;
}

/** A cloud drive integration (Google Drive, OneDrive): account, the app's folder, automatic export, disconnect. */
export function FolderExportCard({
  name,
  icon,
  description,
  privacyNote,
  overview,
  isConnecting,
  onConnect,
  onOpenFolder,
  onAutoExportChange,
  onDisconnect,
}: FolderExportCardProps) {
  const theme = useTheme();
  const connection = overview.connection;
  const folderUrl = connection?.folder?.url ?? null;

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <ProviderHeader icon={icon} name={name} isConnected={connection !== null} />

      <ThemedText type="small" themeColor="textSecondary">
        {description}
      </ThemedText>

      {privacyNote && (
        <View style={styles.inline}>
          <ShieldCheck color={theme.success} size={IconSize.small} />
          <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
            {privacyNote}
          </ThemedText>
        </View>
      )}

      {!overview.available && (
        <ThemedText type="caption" themeColor="warning">
          {strings.integrations.notAvailable}
        </ThemedText>
      )}

      {overview.available && !connection && (
        <Button label={strings.integrations.connect(name)} loading={isConnecting} onPress={onConnect} />
      )}

      {connection && (
        <View style={styles.connected}>
          {connection.account_email && (
            <ThemedText type="caption" themeColor="textSecondary">
              {`${strings.integrations.account}: ${connection.account_email}`}
            </ThemedText>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.integrations.openFolder}
            accessibilityState={{ disabled: folderUrl === null }}
            disabled={folderUrl === null}
            onPress={() => folderUrl && onOpenFolder(folderUrl)}
            style={({ pressed }) => [
              styles.folder,
              {
                backgroundColor: pressed ? theme.backgroundSelected : theme.background,
                borderColor: theme.border,
              },
            ]}>
            <FolderOpen color={theme.accent} size={IconSize.medium} />
            <View style={styles.flex}>
              <ThemedText type="caption" themeColor="textSecondary">
                {strings.integrations.folder}
              </ThemedText>
              <ThemedText type="smallBold" numberOfLines={1}>
                {connection.folder?.title ?? strings.integrations.folderPending}
              </ThemedText>
            </View>
            {folderUrl && <ExternalLink color={theme.textSecondary} size={IconSize.small} />}
          </Pressable>

          <View style={[styles.switch, { backgroundColor: theme.background }]}>
            <SwitchRow
              title={strings.integrations.autoExport}
              subtitle={strings.integrations.autoExportHint(name)}
              value={connection.auto_export}
              onValueChange={onAutoExportChange}
            />
          </View>

          <ExportStatus lastExportAt={connection.last_export_at} lastError={connection.last_error} />

          <Button label={strings.integrations.disconnect} variant="danger" compact onPress={onDisconnect} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.large, padding: Spacing.three, gap: Spacing.three },
  flex: { flex: 1, gap: Spacing.half },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  connected: { gap: Spacing.three },
  folder: {
    minHeight: MinTouchSize + Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  switch: { borderRadius: Radius.medium, overflow: 'hidden' },
});
