import { AudioLines, ChevronRight, Info, Mic, PenLine, Play, UserRound } from '@/shared/icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatDate, formatDayLabel, formatTime } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { Button, Chip, Sheet, ThemedText } from '@/shared/ui';
import type { ActionItem } from '@/shared/types/api';

import { useGetTaskSourceQuery } from '../api/tasks-api';
import { isOverdue } from '../model/action-items';
import { describeMention, lacksContext } from '../model/task-context';

const ICON_TILE_SIZE = 36;
const QUOTE_BAR_WIDTH = 3;

interface TaskDetailSheetProps {
  item: ActionItem | null;
  onToggle: (item: ActionItem) => void;
  onEdit: (item: ActionItem) => void;
  /** Opens the recording, optionally playing from a second. */
  onOpenRecording: (recordingId: string, startSec?: number) => void;
  onClose: () => void;
}

/** Everything about a task: status, deadline, owner and where it comes from (recording, speaker, quote). */
export function TaskDetailSheet({ item, onToggle, onEdit, onOpenRecording, onClose }: TaskDetailSheetProps) {
  return (
    <Sheet visible={item !== null} onClose={onClose} title={strings.tasks.detailTitle}>
      {item && (
        <TaskDetail
          item={item}
          onToggle={() => {
            onClose();
            onToggle(item);
          }}
          onEdit={() => {
            onClose();
            onEdit(item);
          }}
          onOpenRecording={(recordingId, startSec) => {
            onClose();
            onOpenRecording(recordingId, startSec);
          }}
        />
      )}
    </Sheet>
  );
}

interface TaskDetailProps {
  item: ActionItem;
  onToggle: () => void;
  onEdit: () => void;
  onOpenRecording: (recordingId: string, startSec?: number) => void;
}

function TaskDetail({ item, onToggle, onEdit, onOpenRecording }: TaskDetailProps) {
  const theme = useTheme();
  const recordingId = item.recording_id;
  const { data: source } = useGetTaskSourceQuery(recordingId ?? '', { skip: recordingId === undefined });
  const mention = describeMention(item);
  const overdue = isOverdue(item);

  return (
    <View style={styles.container}>
      <ThemedText type="subtitle" style={item.is_completed && styles.completed}>
        {item.text}
      </ThemedText>

      <View style={styles.chips}>
        <Chip
          label={item.is_completed ? strings.tasks.statusDone : strings.tasks.statusPending}
          tone={item.is_completed ? 'success' : 'accent'}
        />
        {item.due_date_time && (
          <Chip
            label={
              overdue
                ? `${strings.tasks.overdue} · ${formatDate(item.due_date_time)}`
                : strings.tasks.dueOn(formatDate(item.due_date_time))
            }
            tone={overdue ? 'danger' : 'neutral'}
          />
        )}
      </View>

      {item.assignee && (
        <View style={styles.inline}>
          <UserRound color={theme.textSecondary} size={IconSize.small} />
          <ThemedText type="small" themeColor="textSecondary">
            {`${strings.tasks.assigneeLabel}: `}
            <ThemedText type="smallBold">{item.assignee}</ThemedText>
          </ThemedText>
        </View>
      )}

      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
        {strings.tasks.originSection}
      </ThemedText>
      <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
        {recordingId === undefined ? (
          <View style={styles.sourceRow}>
            <View style={[styles.iconTile, { backgroundColor: theme.successSoft }]}>
              <PenLine color={theme.success} size={IconSize.small} />
            </View>
            <ThemedText type="smallBold" style={styles.flex}>
              {strings.tasks.addedByYou(formatDayLabel(item.created_at))}
            </ThemedText>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.tasks.openRecording(source?.title ?? strings.tasks.recordingFallback)}
            onPress={() => onOpenRecording(recordingId)}
            style={({ pressed }) => [styles.sourceRow, pressed && styles.pressed]}>
            <View style={[styles.iconTile, { backgroundColor: theme.accentSoft }]}>
              <AudioLines color={theme.accent} size={IconSize.small} />
            </View>
            <View style={styles.flex}>
              <ThemedText type="smallBold" numberOfLines={2}>
                {source?.title ?? strings.tasks.recordingFallback}
              </ThemedText>
              {source && (
                <ThemedText type="caption" themeColor="textSecondary">
                  {`${formatDayLabel(source.recorded_at)} · ${formatTime(source.recorded_at)}`}
                </ThemedText>
              )}
            </View>
            <ChevronRight color={theme.textSecondary} size={IconSize.small} />
          </Pressable>
        )}

        {mention && (
          <View style={[styles.inline, styles.cardLine]}>
            <Mic color={theme.textSecondary} size={IconSize.small} />
            <ThemedText type="small" themeColor="textSecondary">
              {mention}
            </ThemedText>
          </View>
        )}

        {item.source_quote && (
          <View style={[styles.quote, { borderLeftColor: theme.accent }]}>
            <ThemedText type="small" style={styles.quoteText}>
              {`«${item.source_quote}»`}
            </ThemedText>
          </View>
        )}

        {recordingId !== undefined && item.source_start_sec !== undefined && (
          <Button
            label={strings.tasks.listenMoment}
            icon={Play}
            variant="secondary"
            compact
            onPress={() => onOpenRecording(recordingId, item.source_start_sec)}
          />
        )}

        {lacksContext(item) && (
          <View style={[styles.inline, styles.cardLine]}>
            <Info color={theme.textSecondary} size={IconSize.small} />
            <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
              {strings.tasks.noContext}
            </ThemedText>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <Button label={strings.common.edit} variant="secondary" onPress={onEdit} style={styles.flex} />
        <Button
          label={item.is_completed ? strings.tasks.markPendingAction : strings.tasks.markDoneAction}
          onPress={onToggle}
          style={styles.flex}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three },
  completed: { textDecorationLine: 'line-through' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  sectionTitle: { textTransform: 'uppercase', marginBottom: -Spacing.one },
  card: { borderRadius: Radius.large, padding: Spacing.three, gap: Spacing.three },
  cardLine: { alignItems: 'flex-start' },
  sourceRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  pressed: { opacity: 0.6 },
  iconTile: {
    width: ICON_TILE_SIZE,
    height: ICON_TILE_SIZE,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  quote: { borderLeftWidth: QUOTE_BAR_WIDTH, paddingLeft: Spacing.three, paddingVertical: Spacing.one },
  quoteText: { fontStyle: 'italic' },
  actions: { flexDirection: 'row', gap: Spacing.two },
});
