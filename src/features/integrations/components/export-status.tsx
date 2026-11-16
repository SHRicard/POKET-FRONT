import { StyleSheet, View } from 'react-native';

import { CircleAlert } from '@/shared/icons';
import { formatDateTime } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { IconSize, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

interface ExportStatusProps {
  lastExportAt: string | null;
  lastError: string | null;
}

/** The last export problem, or when the last recording was sent. */
export function ExportStatus({ lastExportAt, lastError }: ExportStatusProps) {
  const theme = useTheme();
  if (lastError) {
    return (
      <View style={styles.inline}>
        <CircleAlert color={theme.danger} size={IconSize.small} />
        <ThemedText type="caption" themeColor="danger" style={styles.text}>
          {strings.integrations.lastError(lastError)}
        </ThemedText>
      </View>
    );
  }
  if (!lastExportAt) return null;
  return (
    <ThemedText type="caption" themeColor="textSecondary">
      {strings.integrations.lastExport(formatDateTime(lastExportAt))}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  text: { flex: 1 },
});
