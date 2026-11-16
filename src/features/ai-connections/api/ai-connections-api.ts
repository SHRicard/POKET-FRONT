import { api, LIST_ID } from '@/shared/api';
import type { AiConnectionRequest, AiConnectionsOverview } from '@/shared/types/api';

const CONNECTIONS_TAG = { type: 'AiConnection', id: LIST_ID } as const;

const aiConnectionsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getAiConnections: build.query<AiConnectionsOverview, void>({
      query: () => '/ai-connections',
      providesTags: [CONNECTIONS_TAG],
    }),
    revokeAiConnection: build.mutation<void, string>({
      query: (id) => ({ url: `/ai-connections/${id}`, method: 'DELETE' }),
      invalidatesTags: [CONNECTIONS_TAG],
    }),
    /** Which assistant is asking for access with the code shown in its browser page. */
    lookupAiConnectionRequest: build.mutation<AiConnectionRequest, string>({
      query: (code) => ({ url: '/ai-connections/requests/lookup', method: 'POST', body: { code } }),
    }),
    decideAiConnectionRequest: build.mutation<void, { code: string; approve: boolean }>({
      query: ({ code, approve }) => ({
        url: `/ai-connections/requests/${approve ? 'approve' : 'deny'}`,
        method: 'POST',
        body: { code },
      }),
      // The connection itself appears once the assistant exchanges the code: refresh then.
      invalidatesTags: [CONNECTIONS_TAG],
    }),
  }),
});

export const {
  useGetAiConnectionsQuery,
  useRevokeAiConnectionMutation,
  useLookupAiConnectionRequestMutation,
  useDecideAiConnectionRequestMutation,
} = aiConnectionsApi;
