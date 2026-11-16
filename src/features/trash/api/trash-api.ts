import { api, LIST_ID } from '@/shared/api';
import type { Page, Recording } from '@/shared/types/api';

import { TRASH_PAGE_SIZE } from '../constants';

const TRASH_LIST_TAG = { type: 'Trash', id: LIST_ID } as const;
const RECORDING_LIST_TAG = { type: 'Recording', id: LIST_ID } as const;

const trashApi = api.injectEndpoints({
  endpoints: (build) => ({
    listTrash: build.infiniteQuery<Page<Recording>, void, string | null>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
      },
      query: ({ pageParam }) => ({
        url: '/recycle-bin',
        params: { limit: TRASH_PAGE_SIZE, cursor: pageParam ?? undefined },
      }),
      providesTags: [TRASH_LIST_TAG],
    }),
    restoreRecording: build.mutation<Recording, string>({
      query: (id) => ({ url: `/recycle-bin/recordings/${id}/restore`, method: 'POST' }),
      invalidatesTags: [TRASH_LIST_TAG, RECORDING_LIST_TAG],
    }),
    /** Permanent: removes the audio and everything derived from it. */
    purgeRecording: build.mutation<void, string>({
      query: (id) => ({ url: `/recycle-bin/recordings/${id}`, method: 'DELETE' }),
      invalidatesTags: [TRASH_LIST_TAG],
    }),
  }),
});

export const { useListTrashInfiniteQuery, useRestoreRecordingMutation, usePurgeRecordingMutation } = trashApi;
