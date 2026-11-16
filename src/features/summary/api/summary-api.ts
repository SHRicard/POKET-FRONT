import { api, LIST_ID } from '@/shared/api';
import type { CreateSummaryRequest, RecordingEnvelope, Summary } from '@/shared/types/api';

const summaryApi = api.injectEndpoints({
  endpoints: (build) => ({
    listSummaries: build.query<Summary[], string>({
      query: (recordingId) => `/recordings/${recordingId}/summaries`,
      providesTags: (_result, _error, recordingId) => [{ type: 'Summary', id: recordingId }],
    }),
    createSummary: build.mutation<RecordingEnvelope, CreateSummaryRequest>({
      query: ({ id, ...body }) => ({ url: `/recordings/${id}/summaries`, method: 'POST', body }),
      // The recording goes to `queued`, which restarts the status polling.
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Recording', id },
        { type: 'Recording', id: LIST_ID },
      ],
    }),
  }),
});

export const { useListSummariesQuery, useCreateSummaryMutation } = summaryApi;
