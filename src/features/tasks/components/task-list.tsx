import { useRouter } from 'expo-router';
import { ListChecks, Pencil, Trash2 } from '@/shared/icons';
import { useState } from 'react';
import { FlatList, SectionList, StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/shared/api';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  OptionSheet,
  ScreenHeader,
  SectionHeader,
  SpotlightIds,
  SpotlightTarget,
  type SheetOption,
} from '@/shared/ui';
import type { ActionItem } from '@/shared/types/api';

import { useListActionItemsQuery } from '../api/tasks-api';
import { useTaskActions } from '../hooks/use-task-actions';
import { groupTasksByRecording } from '../model/task-groups';
import { matchesTaskFilter, summarizeTasks, type TaskFilter } from '../model/task-summary';
import { AddTaskButton } from './add-task-button';
import { AddTaskField } from './add-task-field';
import { TaskDetailSheet } from './task-detail-sheet';
import { NewTaskSheet, TaskEditorSheet } from './task-editor-sheet';
import { TaskFilterTiles } from './task-filter-tiles';
import { TaskGroupSection } from './task-group-section';
import { TaskProgressCard } from './task-progress-card';
import { TaskRow } from './task-row';

interface TaskListProps {
  /** Shows the screen header (title and the new-task button) and the progress card: the Tareas tab. */
  headerTitle?: string;
  /** When set, only the tasks of this recording are listed and new tasks are attached to it. */
  recordingId?: string;
}

type TaskAction = 'edit' | 'delete';

const getTaskActions = (): readonly SheetOption<TaskAction>[] => [
  { value: 'edit', label: strings.common.edit, icon: Pencil },
  { value: 'delete', label: strings.common.delete, icon: Trash2, destructive: true },
];

/** Empty state of a filter when the user does have tasks. */
function getFilteredEmptyCopy(filter: TaskFilter): { title: string; message: string } {
  if (filter === 'done') return { title: strings.tasks.noneDone, message: strings.tasks.noneDoneMessage };
  if (filter === 'soon') return { title: strings.tasks.noneSoon, message: strings.tasks.noneSoonMessage };
  return { title: strings.tasks.allDone, message: strings.tasks.allDoneMessage };
}

/**
 * Tasks with add, toggle, edit and delete. The tab shows a progress card, filter tiles and the
 * tasks grouped by recording; inside a recording they are listed as Pendientes / Hechas cards.
 */
export function TaskList({ recordingId, headerTitle }: TaskListProps) {
  const router = useRouter();
  const open = useListActionItemsQuery({ status: 'open', recording_id: recordingId });
  const done = useListActionItemsQuery({ status: 'done', recording_id: recordingId });
  const actions = useTaskActions(recordingId);
  const [menuItem, setMenuItem] = useState<ActionItem | null>(null);
  const [editingItem, setEditingItem] = useState<ActionItem | null>(null);
  const [detailItem, setDetailItem] = useState<ActionItem | null>(null);
  const [filter, setFilter] = useState<TaskFilter>('open');
  const [isCreating, setCreating] = useState(false);

  const refetch = () => {
    void open.refetch();
    void done.refetch();
  };

  /** Opens the recording; with `startSec` it starts playing at that moment (`?t=`). */
  const openSource = (sourceRecordingId: string, startSec?: number) =>
    router.push({
      pathname: '/recording/[id]',
      params:
        startSec === undefined ? { id: sourceRecordingId } : { id: sourceRecordingId, t: String(Math.floor(startSec)) },
    });

  const runMenuAction = (action: TaskAction) => {
    if (!menuItem) return;
    if (action === 'edit') setEditingItem(menuItem);
    else void actions.remove(menuItem);
  };

  const header =
    headerTitle === undefined ? (
      <AddTaskField onAdd={(text) => void actions.add(text)} />
    ) : (
      <ScreenHeader
        title={headerTitle}
        actions={
          <SpotlightTarget id={SpotlightIds.tasksAdd}>
            <AddTaskButton onPress={() => setCreating(true)} />
          </SpotlightTarget>
        }
      />
    );

  const sheets = (
    <>
      <OptionSheet
        visible={menuItem !== null}
        options={getTaskActions()}
        onSelect={runMenuAction}
        onClose={() => setMenuItem(null)}
      />
      <NewTaskSheet
        visible={isCreating}
        onCreate={({ text, due_date_time }) => void actions.add(text, due_date_time)}
        onClose={() => setCreating(false)}
      />
      <TaskDetailSheet
        item={detailItem}
        onToggle={(item) => void actions.toggle(item)}
        onEdit={setEditingItem}
        onOpenRecording={openSource}
        onClose={() => setDetailItem(null)}
      />
      <TaskEditorSheet
        item={editingItem}
        onSave={(item, changes) => void actions.edit(item, changes)}
        onClose={() => setEditingItem(null)}
      />
    </>
  );

  if (open.isLoading || done.isLoading || !open.data || !done.data) {
    return (
      <View style={styles.container}>
        {header}
        {open.isLoading || done.isLoading ? (
          <LoadingState />
        ) : (
          <ErrorState message={getErrorMessage(open.error ?? done.error)} onRetry={refetch} />
        )}
        {sheets}
      </View>
    );
  }

  const toggle = (task: ActionItem) => void actions.toggle(task);
  const isRefreshing = open.isFetching || done.isFetching;
  const emptyState = (
    <EmptyState
      icon={ListChecks}
      title={strings.tasks.emptyTitle}
      message={recordingId ? strings.tasks.emptyRecordingMessage : strings.tasks.emptyMessage}
    />
  );

  if (recordingId !== undefined) {
    const sections = [
      { title: `${strings.tasks.pending} · ${open.data.length}`, data: open.data },
      { title: `${strings.tasks.done} · ${done.data.length}`, data: done.data },
    ].filter((section) => section.data.length > 0);

    return (
      <View style={styles.container}>
        {header}
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          refreshing={isRefreshing}
          onRefresh={refetch}
          keyboardShouldPersistTaps="handled"
          stickySectionHeadersEnabled={false}
          contentContainerStyle={sections.length === 0 ? styles.emptyContent : styles.content}
          renderSectionHeader={({ section }) => <SectionHeader title={section.title} />}
          ItemSeparatorComponent={TaskSeparator}
          renderItem={({ item }) => (
            <TaskRow
              item={item}
              variant="card"
              onToggle={toggle}
              onOpenActions={setMenuItem}
              onOpenDetail={setDetailItem}
            />
          )}
          ListEmptyComponent={emptyState}
        />
        {sheets}
      </View>
    );
  }

  const summary = summarizeTasks(open.data, done.data);
  const hasAnyTask = summary.total > 0;
  // Counters use every task of the recording; the filter only hides rows.
  const groups = groupTasksByRecording(open.data, done.data)
    .map((group) => ({ ...group, items: group.items.filter((item) => matchesTaskFilter(item, filter)) }))
    .filter((group) => group.items.length > 0);
  const filteredEmpty = getFilteredEmptyCopy(filter);

  return (
    <View style={styles.container}>
      {header}
      <FlatList
        data={groups}
        keyExtractor={(group) => group.key}
        refreshing={isRefreshing}
        onRefresh={refetch}
        contentContainerStyle={hasAnyTask ? styles.groupsContent : styles.emptyContent}
        ListHeaderComponent={
          hasAnyTask ? (
            <>
              <TaskProgressCard summary={summary} onViewPending={() => setFilter('open')} />
              <SpotlightTarget id={SpotlightIds.tasksFilters}>
                <TaskFilterTiles summary={summary} value={filter} onChange={setFilter} />
              </SpotlightTarget>
            </>
          ) : undefined
        }
        renderItem={({ item: group }) => (
          <TaskGroupSection
            group={group}
            onToggle={toggle}
            onOpenActions={setMenuItem}
            onOpenRecording={openSource}
            onOpenDetail={setDetailItem}
          />
        )}
        ListEmptyComponent={
          hasAnyTask ? (
            <View style={styles.filteredEmpty}>
              <EmptyState icon={ListChecks} title={filteredEmpty.title} message={filteredEmpty.message} />
            </View>
          ) : (
            emptyState
          )
        }
      />
      {sheets}
    </View>
  );
}

function TaskSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  separator: { height: Spacing.two },
  content: { paddingBottom: Spacing.five },
  groupsContent: { paddingBottom: Spacing.six },
  emptyContent: { flexGrow: 1 },
  filteredEmpty: { paddingTop: Spacing.five },
});
