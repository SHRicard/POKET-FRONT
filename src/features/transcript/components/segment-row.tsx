import { Ellipsis } from '@/shared/icons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatClock } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { IconButton, ThemedText } from '@/shared/ui';
import type { TranscriptSegment } from '@/shared/types/api';

import { speakerDisplayName } from '../model/segments';

interface SegmentRowProps {
  segment: TranscriptSegment;
  speakerColor: string;
  isActive: boolean;
  onPlay: (segment: TranscriptSegment) => void;
  onOpenActions: (segment: TranscriptSegment) => void;
}

/** One transcript segment: tap to play from its start, "more" to rename the speaker or edit. */
function SegmentRowComponent({ segment, speakerColor, isActive, onPlay, onOpenActions }: SegmentRowProps) {
  const theme = useTheme();
  const time = formatClock(segment.start_time);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${speakerDisplayName(segment)}. ${segment.text}`}
      accessibilityHint={strings.transcript.playFrom(time)}
      accessibilityState={{ selected: isActive }}
      onPress={() => onPlay(segment)}
      onLongPress={() => onOpenActions(segment)}
      style={[styles.row, isActive && { backgroundColor: theme.accentSoft }]}>
      <View style={styles.header}>
        <ThemedText type="caption" themeColor="textSecondary">
          {time}
        </ThemedText>
        <ThemedText type="smallBold" style={[styles.speaker, { color: speakerColor }]} numberOfLines={1}>
          {speakerDisplayName(segment)}
        </ThemedText>
        <IconButton
          icon={Ellipsis}
          size={IconSize.medium}
          color="textSecondary"
          accessibilityLabel={strings.transcript.segmentActions}
          onPress={() => onOpenActions(segment)}
          style={styles.more}
        />
      </View>
      <ThemedText>{segment.text}</ThemedText>
    </Pressable>
  );
}

export const SegmentRow = memo(SegmentRowComponent);

const MORE_BUTTON_SIZE = 32;

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.medium,
    gap: Spacing.one,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  speaker: { flex: 1 },
  more: { width: MORE_BUTTON_SIZE, height: MORE_BUTTON_SIZE },
});
