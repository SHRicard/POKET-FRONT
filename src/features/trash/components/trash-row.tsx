import { ArchiveRestore, Trash2 } from '@/shared/icons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatDate, formatDuration } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { IconSize, Spacing } from '@/shared/theme';
import { IconButton, ThemedText } from '@/shared/ui';
import type { Recording } from '@/shared/types/api';

interface TrashRowProps {
  recording: Recording;
  onRestore: (recording: Recording) => void;
  onPurge: (recording: Recording) => void;
}

function TrashRowComponent({ recording, onRestore, onPurge }: TrashRowProps) {
  const title = recording.title || strings.recordings.untitled;
  const deletedLabel = recording.deleted_at
    ? strings.trash.deletedOn(formatDate(recording.deleted_at))
    : formatDate(recording.recorded_at);

  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <ThemedText numberOfLines={1}>{title}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {`${deletedLabel} · ${formatDuration(recording.duration_sec)}`}
        </ThemedText>
      </View>
      <IconButton
        icon={ArchiveRestore}
        size={IconSize.medium}
        color="accent"
        accessibilityLabel={`${strings.trash.restore}: ${title}`}
        onPress={() => onRestore(recording)}
      />
      <IconButton
        icon={Trash2}
        size={IconSize.medium}
        color="danger"
        accessibilityLabel={`${strings.trash.deleteForever}: ${title}`}
        onPress={() => onPurge(recording)}
      />
    </View>
  );
}

export const TrashRow = memo(TrashRowComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
    paddingVertical: Spacing.one,
  },
  texts: { flex: 1 },
});
