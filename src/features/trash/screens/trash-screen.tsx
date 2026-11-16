import { Trash2 } from '@/shared/icons';
import { FlatList, StyleSheet } from 'react-native';

import { getErrorMessage } from '@/shared/api';
import { confirm, notify } from '@/shared/lib/confirm';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { EmptyState, ErrorState, LoadingState, Screen } from '@/shared/ui';
import type { Recording } from '@/shared/types/api';

import {
  useListTrashInfiniteQuery,
  usePurgeRecordingMutation,
  useRestoreRecordingMutation,
} from '../api/trash-api';
import { TrashRow } from '../components/trash-row';
import { LIST_END_REACHED_THRESHOLD } from '../constants';

const SCREEN_EDGES = ['left', 'right', 'bottom'] as const;

/** Recycle bin: restore a recording or delete it for good. */
export function TrashScreen() {
  const trash = useListTrashInfiniteQuery();
  const [restoreRecording] = useRestoreRecordingMutation();
  const [purgeRecording] = usePurgeRecordingMutation();
  const recordings = trash.data?.pages.flatMap((page) => page.items) ?? [];

  const restore = async (recording: Recording) => {
    const result = await restoreRecording(recording.id);
    if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
  };

  const purge = async (recording: Recording) => {
    const accepted = await confirm({
      title: strings.trash.deleteForever,
      message: `${recording.title || strings.recordings.untitled}\n\n${strings.trash.deleteForeverConfirm}`,
      confirmLabel: strings.trash.deleteForever,
      destructive: true,
    });
    if (!accepted) return;
    const result = await purgeRecording(recording.id);
    if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
  };

  const loadMore = () => {
    if (trash.hasNextPage && !trash.isFetching) void trash.fetchNextPage();
  };

  if (trash.isLoading) return <LoadingState />;
  if (!trash.data) {
    return <ErrorState message={getErrorMessage(trash.error)} onRetry={() => void trash.refetch()} />;
  }

  return (
    <Screen edges={SCREEN_EDGES}>
      <FlatList
        data={recordings}
        keyExtractor={(recording) => recording.id}
        refreshing={trash.isFetching && !trash.isFetchingNextPage}
        onRefresh={() => void trash.refetch()}
        onEndReached={loadMore}
        onEndReachedThreshold={LIST_END_REACHED_THRESHOLD}
        contentContainerStyle={recordings.length === 0 ? styles.emptyContent : styles.content}
        renderItem={({ item }) => (
          <TrashRow
            recording={item}
            onRestore={(recording) => void restore(recording)}
            onPurge={(recording) => void purge(recording)}
          />
        )}
        ListEmptyComponent={
          <EmptyState icon={Trash2} title={strings.trash.emptyTitle} message={strings.trash.emptyMessage} />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: Spacing.two },
  emptyContent: { flexGrow: 1 },
});
