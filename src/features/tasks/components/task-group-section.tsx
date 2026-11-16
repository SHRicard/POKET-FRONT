import { ChevronRight } from '@/shared/icons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';
import type { ActionItem } from '@/shared/types/api';

import { useGetTaskSourceQuery } from '../api/tasks-api';
import type { TaskGroup } from '../model/task-groups';
import { TaskRow } from './task-row';

interface TaskGroupSectionProps {
  group: TaskGroup;
  onToggle: (item: ActionItem) => void;
  onOpenActions: (item: ActionItem) => void;
  onOpenRecording: (recordingId: string) => void;
  onOpenDetail: (item: ActionItem) => void;
}

/** Recording title + "1/2" header (opens the recording) over a compact grouped list of its tasks. */
function TaskGroupSectionComponent({
  group,
  onToggle,
  onOpenActions,
  onOpenRecording,
  onOpenDetail,
}: TaskGroupSectionProps) {
  const theme = useTheme();
  const recordingId = group.recordingId;
  const { data: source } = useGetTaskSourceQuery(recordingId ?? '', { skip: recordingId === undefined });
  const title =
    recordingId === undefined ? strings.tasks.manualGroup : (source?.title ?? strings.tasks.recordingFallback);
  const total = group.pendingCount + group.doneCount;

  const headerContent = (
    <>
      <ThemedText type="smallBold" themeColor="textSecondary" numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.counter}>
        {`${group.doneCount}/${total}`}
      </ThemedText>
      {recordingId !== undefined && <ChevronRight color={theme.textSecondary} size={IconSize.small} />}
    </>
  );

  return (
    <View>
      {recordingId === undefined ? (
        <View style={styles.header}>{headerContent}</View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.tasks.openRecording(title)}
          onPress={() => onOpenRecording(recordingId)}
          style={({ pressed }) => [styles.header, pressed && { opacity: 0.6 }]}>
          {headerContent}
        </Pressable>
      )}
      <View
        accessibilityLabel={strings.tasks.groupProgress(group.doneCount, total)}
        style={[styles.group, { backgroundColor: theme.backgroundElement }]}>
        {group.items.map((item, index) => (
          <View key={item.id}>
            {index > 0 && <View style={[styles.divider, { backgroundColor: theme.border }]} />}
            <TaskRow
              item={item}
              variant="plain"
              onToggle={onToggle}
              onOpenActions={onOpenActions}
              onOpenDetail={onOpenDetail}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

export const TaskGroupSection = memo(TaskGroupSectionComponent);

/** The divider starts after the check circle, like the grouped lists of Grabaciones. */
const DIVIDER_INSET = Spacing.one + MinTouchSize;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  title: { flex: 1, textTransform: 'uppercase' },
  counter: { fontWeight: 700, fontVariant: ['tabular-nums'] },
  group: { marginHorizontal: Spacing.three, borderRadius: Radius.large, overflow: 'hidden' },
  divider: { marginLeft: DIVIDER_INSET, height: StyleSheet.hairlineWidth },
});
