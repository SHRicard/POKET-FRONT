import { useState } from 'react';

import { PROCESSING_POLL_INTERVAL_MS } from '@/shared/lib/constants';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import type { Recording } from '@/shared/types/api';

import { useListRecordingsInfiniteQuery } from '../api/recordings-api';
import { SEARCH_DEBOUNCE_MS } from '../constants';
import { groupRecordingsByDay } from '../model/group-by-day';
import { isRecordingProcessing } from '../model/recording-stage';

/**
 * State of the library list: search (debounced), favorites filter, cursor pagination,
 * day grouping and polling while any listed recording is still being processed.
 */
export function useRecordingsList() {
  const [searchText, setSearchText] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [isPolling, setPolling] = useState(false);
  const [isRefreshing, setRefreshing] = useState(false);
  const debouncedSearch = useDebouncedValue(searchText.trim(), SEARCH_DEBOUNCE_MS);

  const query = useListRecordingsInfiniteQuery(
    { q: debouncedSearch, favorite: favoritesOnly },
    { pollingInterval: isPolling ? PROCESSING_POLL_INTERVAL_MS : 0 },
  );

  const recordings: Recording[] = query.data?.pages.flatMap((page) => page.items) ?? [];
  const hasProcessing = recordings.some(isRecordingProcessing);
  // The polling flag feeds back into the query options, so it is derived state kept in sync
  // during render (React re-renders immediately without committing the stale value).
  if (hasProcessing !== isPolling) setPolling(hasProcessing);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await query.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const loadMore = () => {
    if (query.hasNextPage && !query.isFetching) void query.fetchNextPage();
  };

  return {
    searchText,
    setSearchText,
    favoritesOnly,
    toggleFavoritesOnly: () => setFavoritesOnly((current) => !current),
    /** Back to the full library: clears the search text and the favorites filter. */
    clearFilters: () => {
      setSearchText('');
      setFavoritesOnly(false);
    },
    isFiltering: debouncedSearch.length > 0 || favoritesOnly,
    sections: groupRecordingsByDay(recordings),
    isLoading: query.isLoading,
    isRefreshing,
    isLoadingMore: query.isFetchingNextPage,
    error: query.isError ? query.error : null,
    refresh: () => void refresh(),
    loadMore,
  };
}
