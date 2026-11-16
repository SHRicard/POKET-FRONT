import { AudioLines, CalendarDays, Circle, CircleCheck, Ellipsis } from '@/shared/icons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatDate, formatDayLabel } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme, type ThemeColor } from '@/shared/theme';
import { Chip, IconButton, ThemedText, type ChipTone } from '@/shared/ui';
import type { ActionItem } from '@/shared/types/api';

import { isOverdue, isPendingItem } from '../model/action-items';
import { describeMention } from '../model/task-context';
import { daysUntil, isDueSoon } from '../model/task-groups';

interface TaskRowProps {
  item: ActionItem;
  /**
   * `card`: standalone card with its origin and a "ver grabación" link.
   * `plain`: compact row inside a recording group (which already shows the origin); the deadline
   * is colored text instead of a chip.
   */
  variant: 'card' | 'plain';
  onToggle: (item: ActionItem) => void;
  onOpenActions: (item: ActionItem) => void;
  onOpenSource?: (recordingId: string) => void;
  /** Tapping the text opens the task details. */
  onOpenDetail?: (item: ActionItem) => void;
}

const PENDING_OPACITY = 0.5;

const DUE_TEXT_COLORS: Record<ChipTone, ThemeColor> = {
  danger: 'danger',
  warning: 'warning',
  neutral: 'textSecondary',
  accent: 'accent',
  success: 'success',
};

/** "Detectada en una grabación · Ayer" or "Añadida por ti · Hoy". */
function describeOrigin(item: ActionItem): string {
  const day = formatDayLabel(item.created_at);
  return item.origin === 'summary' ? strings.tasks.fromRecording(day) : strings.tasks.addedByYou(day);
}

/** Deadline chip: red when overdue, amber when due within two days, neutral otherwise. */
function describeDue(item: ActionItem): { label: string; tone: ChipTone } | null {
  if (!item.due_date_time || item.is_completed) return null;
  const date = formatDate(item.due_date_time);
  if (isOverdue(item)) return { label: `${strings.tasks.overdue} · ${date}`, tone: 'danger' };
  if (isDueSoon(item)) {
    const days = daysUntil(item.due_date_time);
    const label = days === 0 ? strings.tasks.dueToday : days === 1 ? strings.tasks.dueTomorrow : date;
    return { label, tone: 'warning' };
  }
  return { label: strings.tasks.dueOn(date), tone: 'neutral' };
}

function TaskRowComponent({ item, variant, onToggle, onOpenActions, onOpenSource, onOpenDetail }: TaskRowProps) {
  const theme = useTheme();
  const isPending = isPendingItem(item);
  const recordingId = item.recording_id;
  const due = describeDue(item);
  const mention = describeMention(item);
  const isCard = variant === 'card';
  const showSource = isCard && onOpenSource !== undefined && recordingId !== undefined;

  return (
    <View
      style={[
        styles.row,
        isCard && [styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }],
        isPending && styles.pending,
      ]}>
      <IconButton
        icon={item.is_completed ? CircleCheck : Circle}
        color={item.is_completed ? 'success' : 'textSecondary'}
        accessibilityLabel={
          item.is_completed ? strings.tasks.markPending(item.text) : strings.tasks.markDone(item.text)
        }
        disabled={isPending}
        onPress={() => onToggle(item)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.tasks.openDetail(item.text)}
        disabled={isPending || onOpenDetail === undefined}
        onPress={() => onOpenDetail?.(item)}
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}>
        <ThemedText
          type={isCard ? 'body' : 'small'}
          themeColor={item.is_completed ? 'textSecondary' : 'text'}
          style={[!isCard && styles.plainText, item.is_completed && styles.completed]}>
          {item.text}
        </ThemedText>
        {mention && (
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {mention}
          </ThemedText>
        )}
        {!isCard && due && (
          <ThemedText type="caption" themeColor={DUE_TEXT_COLORS[due.tone]} style={styles.dueText}>
            {due.label}
          </ThemedText>
        )}
        {isCard && (
          <ThemedText type="caption" themeColor="textSecondary">
            {describeOrigin(item)}
          </ThemedText>
        )}
        {isCard && (due || showSource) && (
          <View style={styles.meta}>
            {due && <Chip label={due.label} icon={CalendarDays} tone={due.tone} />}
            {showSource && (
              <Chip
                label={strings.tasks.viewSource}
                icon={AudioLines}
                tone="accent"
                onPress={() => onOpenSource(recordingId)}
              />
            )}
          </View>
        )}
      </Pressable>
      <IconButton
        icon={Ellipsis}
        size={IconSize.medium}
        color="textSecondary"
        accessibilityLabel={strings.tasks.taskOptions}
        disabled={isPending}
        onPress={() => onOpenActions(item)}
      />
    </View>
  );
}

export const TaskRow = memo(TaskRowComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.one,
    paddingVertical: Spacing.one,
  },
  card: {
    marginHorizontal: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pending: { opacity: PENDING_OPACITY },
  body: { flex: 1, gap: Spacing.one, paddingVertical: Spacing.two },
  completed: { textDecorationLine: 'line-through' },
  plainText: { fontWeight: 600 },
  pressed: { opacity: 0.6 },
  dueText: { fontWeight: 700 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, paddingTop: Spacing.one },
});
