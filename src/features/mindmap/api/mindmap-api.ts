import { api } from '@/shared/api';
import type { MindMap, MindMapType } from '@/shared/types/api';

const mindmapApi = api.injectEndpoints({
  endpoints: (build) => ({
    getMindMap: build.query<MindMap, string>({
      query: (recordingId) => `/recordings/${recordingId}/mindmap`,
      providesTags: (_result, _error, recordingId) => [{ type: 'MindMap', id: recordingId }],
    }),
    /** Generated synchronously by the backend: the request may take 10–30 s. */
    generateMindMap: build.mutation<MindMap, { recordingId: string; type?: MindMapType }>({
      query: ({ recordingId, type }) => ({
        url: `/recordings/${recordingId}/mindmap`,
        method: 'POST',
        body: { type },
      }),
      async onQueryStarted({ recordingId }, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(mindmapApi.util.upsertQueryData('getMindMap', recordingId, data));
      },
    }),
  }),
});

export const { useGetMindMapQuery, useGenerateMindMapMutation } = mindmapApi;
