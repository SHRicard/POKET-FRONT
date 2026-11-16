import { api, LIST_ID } from '@/shared/api';
import type {
  RecordingEnvelope,
  RenameSpeakerRequest,
  RetranscribeRequest,
  Transcript,
  TranscriptEditRequest,
} from '@/shared/types/api';

const transcriptApi = api.injectEndpoints({
  endpoints: (build) => ({
    getTranscript: build.query<Transcript, string>({
      query: (recordingId) => `/recordings/${recordingId}/transcript`,
      providesTags: (_result, _error, recordingId) => [{ type: 'Transcript', id: recordingId }],
    }),
    retranscribe: build.mutation<RecordingEnvelope, RetranscribeRequest>({
      query: ({ id, language }) => ({
        url: `/recordings/${id}/transcribe`,
        method: 'POST',
        body: { language },
      }),
      // The recording goes back to `queued`, which restarts the status polling.
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Recording', id },
        { type: 'Recording', id: LIST_ID },
      ],
    }),
    renameSpeaker: build.mutation<Transcript, RenameSpeakerRequest>({
      query: ({ recording_id, ...body }) => ({
        url: `/recordings/${recording_id}/speakers/rename`,
        method: 'POST',
        body,
      }),
      async onQueryStarted({ recording_id }, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(transcriptApi.util.upsertQueryData('getTranscript', recording_id, data));
      },
    }),
    editTranscript: build.mutation<Transcript, TranscriptEditRequest>({
      query: (body) => ({ url: '/transcript-edit', method: 'POST', body }),
      async onQueryStarted({ recording_id }, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(transcriptApi.util.upsertQueryData('getTranscript', recording_id, data));
      },
    }),
  }),
});

export const {
  useGetTranscriptQuery,
  useRetranscribeMutation,
  useRenameSpeakerMutation,
  useEditTranscriptMutation,
} = transcriptApi;
