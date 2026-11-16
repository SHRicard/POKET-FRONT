import { Pressable, StyleSheet, View } from 'react-native';

import { ChevronRight } from '@/shared/icons';
import { strings } from '@/shared/strings';
import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { Button, SwitchRow, ThemedText } from '@/shared/ui';
import type { NotionOverview } from '@/shared/types/api';

import { ExportStatus } from './export-status';
import { ProviderHeader } from './provider-header';

const NOTION_INITIAL = 'N';

interface NotionCardProps {
  overview: NotionOverview;
  isConnecting: boolean;
  onConnect: () => void;
  onChooseTarget: () => void;
  onAutoExportChange: (value: boolean) => void;
  onDisconnect: () => void;
}

/** Notion integration: status, destination page, automatic export and disconnect. */
export function NotionCard({
  overview,
  isConnecting,
  onConnect,
  onChooseTarget,
  onAutoExportChange,
  onDisconnect,
}: NotionCardProps) {
  const theme = useTheme();
  const connection = overview.connection;

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <ProviderHeader letter={NOTION_INITIAL} name={strings.integrations.notion} isConnected={connection !== null} />

      <ThemedText type="small" themeColor="textSecondary">
        {strings.integrations.notionDescription}
      </ThemedText>

      {!overview.available && (
        <ThemedText type="caption" themeColor="warning">
          {strings.integrations.notAvailable}
        </ThemedText>
      )}

      {overview.available && !connection && (
        <Button label={strings.integrations.connect(strings.integrations.notion)} loading={isConnecting} onPress={onConnect} />
      )}

      {connection && (
        <View style={styles.connected}>
          {connection.workspace_name && (
            <ThemedText type="caption" themeColor="textSecondary">
              {`${strings.integrations.workspace}: ${connection.workspace_name}`}
            </ThemedText>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${strings.integrations.saveIn}: ${connection.target?.title ?? strings.integrations.chooseTarget}`}
            onPress={onChooseTarget}
            style={({ pressed }) => [
              styles.target,
              {
                backgroundColor: pressed ? theme.backgroundSelected : theme.background,
                borderColor: connection.target ? theme.border : theme.warning,
              },
            ]}>
            <View style={styles.texts}>
              <ThemedText type="caption" themeColor="textSecondary">
                {strings.integrations.saveIn}
              </ThemedText>
              <ThemedText type="smallBold" themeColor={connection.target ? 'text' : 'warning'} numberOfLines={1}>
                {connection.target
                  ? connection.target.title || strings.integrations.untitledPage
                  : strings.integrations.chooseTarget}
              </ThemedText>
            </View>
            <ChevronRight color={theme.textSecondary} size={IconSize.medium} />
          </Pressable>

          <View style={[styles.switch, { backgroundColor: theme.background }]}>
            <SwitchRow
              title={strings.integrations.autoExport}
              subtitle={strings.integrations.autoExportHint(strings.integrations.notion)}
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
  texts: { flex: 1, gap: Spacing.half },
  connected: { gap: Spacing.three },
  target: {
    minHeight: MinTouchSize + Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.medium,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  switch: { borderRadius: Radius.medium, overflow: 'hidden' },
});
