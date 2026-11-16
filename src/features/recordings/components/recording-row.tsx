import { Star } from '@/shared/icons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatDuration, formatTime } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme, type ThemeColor } from '@/shared/theme';
import { IconButton, ThemedText } from '@/shared/ui';
import type { Recording } from '@/shared/types/api';

import { getRecordingStage, type RecordingStage } from '../model/recording-stage';
import { RECORDING_BADGE_SIZE, RecordingBadge } from './recording-badge';

interface RecordingRowProps {
  recording: Recording;
  /** First / last row of its day: the group's rounded corners go on them. */
  isFirst: boolean;
  isLast: boolean;
  onPress: (recording: Recording) => void;
  onToggleFavorite: (recording: Recording) => void;
}

const STAGE_COLORS: Record<RecordingStage, ThemeColor> = {
  pending: 'textSecondary',
  uploading: 'accent',
  transcribing: 'accent',
  summarizing: 'accent',
  ready: 'success',
  error: 'danger',
};

/** Compact row of the library; the rows of one day share a rounded group. */
function RecordingRowComponent({ recording, isFirst, isLast, onPress, onToggleFavorite }: RecordingRowProps) {
  const theme = useTheme();
  const title = recording.title || strings.recordings.untitled;
  const stage = getRecordingStage(recording);
  const tags = recording.tags.map((tag) => `#${tag}`).join(' ');
  const meta = [formatTime(recording.recorded_at), formatDuration(recording.duration_sec), tags]
    .filter((part) => part.length > 0)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.recordings.openRecording(title)}
      onPress={() => onPress(recording)}
      style={({ pressed }) => [
        styles.row,
        isFirst && styles.first,
        isLast && styles.last,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
      ]}>
      {!isFirst && <View style={[styles.divider, { backgroundColor: theme.border }]} />}
      <RecordingBadge stage={stage} />
      <View style={styles.body}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {title}
        </ThemedText>
        <View style={styles.meta}>
          {stage !== 'ready' && (
            <ThemedText type="caption" themeColor={STAGE_COLORS[stage]} style={styles.stage}>
              {strings.recordings.status[stage]}
            </ThemedText>
          )}
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1} style={styles.metaText}>
            {meta}
          </ThemedText>
        </View>
      </View>
      <IconButton
        icon={Star}
        size={IconSize.medium}
        color={recording.is_favorite ? 'warning' : 'textSecondary'}
        solid={recording.is_favorite}
        accessibilityLabel={recording.is_favorite ? strings.recordings.favoriteOff : strings.recordings.favoriteOn}
        onPress={() => onToggleFavorite(recording)}
      />
    </Pressable>
  );
}

export const RecordingRow = memo(RecordingRowComponent);

/** Left inset of the divider: it starts after the badge, like iOS grouped lists. */
const DIVIDER_INSET = Spacing.three + RECORDING_BADGE_SIZE + Spacing.three;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginHorizontal: Spacing.three,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
    paddingVertical: Spacing.two,
  },
  first: { borderTopLeftRadius: Radius.large, borderTopRightRadius: Radius.large },
  last: { borderBottomLeftRadius: Radius.large, borderBottomRightRadius: Radius.large },
  divider: { position: 'absolute', top: 0, right: 0, left: DIVIDER_INSET, height: StyleSheet.hairlineWidth },
  body: { flex: 1, minWidth: 0, gap: Spacing.half },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stage: { fontWeight: 700 },
  metaText: { flexShrink: 1 },
});
