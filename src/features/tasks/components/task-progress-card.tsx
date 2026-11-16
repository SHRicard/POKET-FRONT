import { CircleAlert, ChevronRight } from '@/shared/icons';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

import type { TaskSummary } from '../model/task-summary';

const RING_SIZE = 56;
const RING_STROKE = 5;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
/** Alpha (hex) of the ring track and of the pills on the featured background. */
const TRACK_ALPHA = '47';
const PILL_ALPHA = '33';
const TITLE_FONT_SIZE = 18;
const TITLE_LINE_HEIGHT = 24;

interface TaskProgressCardProps {
  summary: TaskSummary;
  onViewPending: () => void;
}

/** Featured card on top of the Tareas tab: share of tasks done and what is due today. */
export function TaskProgressCard({ summary, onViewPending }: TaskProgressCardProps) {
  const theme = useTheme();
  const progress = summary.total === 0 ? 0 : summary.done / summary.total;
  const percent = Math.round(progress * 100);
  const pillColor = `${theme.onFeatured}${PILL_ALPHA}`;

  return (
    <View style={[styles.card, { backgroundColor: theme.featured }]}>
      <View style={styles.top}>
        <View style={styles.ring} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}>
          <Svg width={RING_SIZE} height={RING_SIZE}>
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              stroke={`${theme.onFeatured}${TRACK_ALPHA}`}
              strokeWidth={RING_STROKE}
              fill="none"
            />
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              stroke={theme.onFeatured}
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              strokeDasharray={`${RING_LENGTH} ${RING_LENGTH}`}
              strokeDashoffset={RING_LENGTH * (1 - progress)}
              fill="none"
              rotation={-90}
              origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
            />
          </Svg>
          <ThemedText type="caption" themeColor="onFeatured" style={styles.percent}>
            {`${percent}%`}
          </ThemedText>
        </View>
        <View style={styles.text}>
          <ThemedText type="caption" themeColor="onFeatured" style={styles.eyebrow}>
            {strings.tasks.progressEyebrow}
          </ThemedText>
          <ThemedText type="smallBold" themeColor="onFeatured" style={styles.title}>
            {strings.tasks.progressTitle(summary.done, summary.total)}
          </ThemedText>
        </View>
      </View>
      <View style={styles.bottom}>
        <View style={[styles.pill, { backgroundColor: pillColor }]}>
          <CircleAlert color={theme.onFeatured} size={IconSize.small} />
          <ThemedText type="caption" themeColor="onFeatured" style={styles.pillText}>
            {summary.dueToday > 0 ? strings.tasks.dueTodayCount(summary.dueToday) : strings.tasks.nothingDueToday}
          </ThemedText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.tasks.viewPending}
          onPress={onViewPending}
          hitSlop={Spacing.two}
          style={({ pressed }) => [styles.pill, { backgroundColor: pillColor, opacity: pressed ? 0.8 : 1 }]}>
          <ThemedText type="caption" themeColor="onFeatured" style={styles.pillText}>
            {strings.tasks.viewPending}
          </ThemedText>
          <ChevronRight color={theme.onFeatured} size={IconSize.small} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.three,
    marginTop: Spacing.three,
    marginBottom: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.large,
    gap: Spacing.three,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  ring: { width: RING_SIZE, height: RING_SIZE, alignItems: 'center', justifyContent: 'center' },
  percent: { position: 'absolute', fontWeight: 800, fontVariant: ['tabular-nums'] },
  text: { flex: 1, gap: Spacing.half },
  eyebrow: { fontWeight: 700, letterSpacing: 0.6, textTransform: 'uppercase', opacity: 0.85 },
  title: { fontSize: TITLE_FONT_SIZE, lineHeight: TITLE_LINE_HEIGHT },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two + Spacing.one,
    paddingVertical: Spacing.one + Spacing.half,
    borderRadius: Radius.pill,
  },
  pillText: { fontWeight: 700 },
});
