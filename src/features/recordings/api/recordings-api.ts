import { api, LIST_ID } from '@/shared/api';
import type {
  AppDefaults,
  CreateRecordingRequest,
  CreateRecordingResponse,
  Page,
  Recording,
  RecordingDetail,
  RecordingEnvelope,
  RecordingStatus,
  RecordingsFilter,
  UpdateRecordingRequest,
} from '@/shared/types/api';

import { RECORDINGS_PAGE_SIZE } from '../constants';

export const RECORDING_LIST_TAG = { type: 'Recording', id: LIST_ID } as const;
const TRASH_LIST_TAG = { type: 'Trash', id: LIST_ID } as const;

export const recordingsApi = api.injectEndpoints({
  endpoints: (build) => ({
    listRecordings: build.infiniteQuery<Page<Recording>, RecordingsFilter, string | null>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
      },
      query: ({ queryArg, pageParam }) => ({
        url: '/recordings',
        params: {
          limit: RECORDINGS_PAGE_SIZE,
          cursor: pageParam ?? undefined,
          q: queryArg.q ? queryArg.q : undefined,
          favorite: queryArg.favorite ? true : undefined,
          tag: queryArg.tag,
        },
      }),
      providesTags: [RECORDING_LIST_TAG],
    }),
    getRecording: build.query<RecordingDetail, string>({
      query: (id) => `/recordings/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Recording', id }],
    }),
    getRecordingStatus: build.query<RecordingStatus, string>({
      query: (id) => `/recordings/${id}/status`,
    }),
    createRecording: build.mutation<CreateRecordingResponse, CreateRecordingRequest>({
      query: (body) => ({ url: '/recordings', method: 'POST', body }),
    }),
    completeUpload: build.mutation<RecordingEnvelope, string>({
      query: (id) => ({ url: `/recordings/${id}/upload-complete`, method: 'POST' }),
      invalidatesTags: (_result, _error, id) => [RECORDING_LIST_TAG, { type: 'Recording', id }],
    }),
    updateRecording: build.mutation<Recording, UpdateRecordingRequest>({
      query: ({ id, ...body }) => ({ url: `/recordings/${id}`, method: 'PATCH', body }),
      // Optimistic: title, favorite and tags change immediately in the detail screen.
      async onQueryStarted({ id, ...patch }, { dispatch, queryFulfilled }) {
        const optimistic = dispatch(
          recordingsApi.util.updateQueryData('getRecording', id, (draft) => {
            Object.assign(draft.recording, patch);
          }),
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(
            recordingsApi.util.updateQueryData('getRecording', id, (draft) => {
              draft.recording = data;
            }),
          );
        } catch {
          // The mutation result already carries the error for the UI; only undo the patch here.
          optimistic.undo();
        }
      },
      invalidatesTags: [RECORDING_LIST_TAG],
    }),
    deleteRecording: build.mutation<void, string>({
      query: (id) => ({ url: `/recordings/${id}`, method: 'DELETE' }),
      invalidatesTags: [RECORDING_LIST_TAG, TRASH_LIST_TAG],
    }),
    getAppDefaults: build.query<AppDefaults, void>({
      query: () => '/app-defaults',
      providesTags: ['AppDefaults'],
    }),
  }),
});

export const {
  useListRecordingsInfiniteQuery,
  useGetRecordingQuery,
  useGetRecordingStatusQuery,
  useUpdateRecordingMutation,
  useDeleteRecordingMutation,
  useGetAppDefaultsQuery,
} = recordingsApi;
