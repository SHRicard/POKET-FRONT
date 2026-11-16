import { api, LIST_ID } from '@/shared/api';
import type {
  ChatMessage,
  ChatSession,
  ChatSessionsFilter,
  ChatSuggestions,
} from '@/shared/types/api';

export const CHAT_SESSION_LIST_TAG = { type: 'ChatSession', id: LIST_ID } as const;

export const chatApi = api.injectEndpoints({
  endpoints: (build) => ({
    listChatSessions: build.query<ChatSession[], ChatSessionsFilter>({
      query: (params) => ({ url: '/chat/sessions', params }),
      providesTags: [CHAT_SESSION_LIST_TAG],
    }),
    createChatSession: build.mutation<ChatSession, ChatSessionsFilter>({
      query: (body) => ({ url: '/chat/sessions', method: 'POST', body }),
      invalidatesTags: [CHAT_SESSION_LIST_TAG],
    }),
    deleteChatSession: build.mutation<void, string>({
      query: (id) => ({ url: `/chat/sessions/${id}`, method: 'DELETE' }),
      invalidatesTags: [CHAT_SESSION_LIST_TAG],
    }),
    getChatMessages: build.query<ChatMessage[], string>({
      query: (sessionId) => `/chat/sessions/${sessionId}/messages`,
      providesTags: (_result, _error, sessionId) => [{ type: 'ChatMessage', id: sessionId }],
    }),
    /** `undefined` asks for global suggestions; an id for suggestions about that recording. */
    getChatSuggestions: build.query<string[], string | undefined>({
      query: (recordingId) => ({ url: '/chat/suggestions', params: { recording_id: recordingId } }),
      transformResponse: (response: ChatSuggestions) => response.suggestions,
    }),
  }),
});

export const {
  useListChatSessionsQuery,
  useCreateChatSessionMutation,
  useDeleteChatSessionMutation,
  useGetChatMessagesQuery,
  useGetChatSuggestionsQuery,
} = chatApi;
