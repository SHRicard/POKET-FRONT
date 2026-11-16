import { api, LIST_ID } from '@/shared/api';
import type {
  FolderExportOverview,
  IntegrationsOverview,
  NotionOverview,
  NotionPageOption,
  UpdateFolderExportRequest,
  UpdateNotionRequest,
} from '@/shared/types/api';

const INTEGRATIONS_TAG = { type: 'Integration', id: LIST_ID } as const;

const integrationsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getIntegrations: build.query<IntegrationsOverview, void>({
      query: () => '/integrations',
      providesTags: [INTEGRATIONS_TAG],
    }),
    /** Starts the OAuth flow; the answer is the Notion page to open in the browser. */
    connectNotion: build.mutation<{ url: string }, void>({
      query: () => ({ url: '/integrations/notion/connect', method: 'POST' }),
    }),
    getNotionPages: build.query<NotionPageOption[], string>({
      query: (q) => ({ url: '/integrations/notion/pages', params: q ? { q } : undefined }),
      transformResponse: (response: { items: NotionPageOption[] }) => response.items,
    }),
    updateNotion: build.mutation<NotionOverview, UpdateNotionRequest>({
      query: (body) => ({ url: '/integrations/notion', method: 'PATCH', body }),
      invalidatesTags: [INTEGRATIONS_TAG],
    }),
    disconnectNotion: build.mutation<void, void>({
      query: () => ({ url: '/integrations/notion', method: 'DELETE' }),
      invalidatesTags: [INTEGRATIONS_TAG],
    }),
    exportToNotion: build.mutation<{ url: string | null }, string>({
      query: (recordingId) => ({ url: `/integrations/notion/export/${recordingId}`, method: 'POST' }),
      invalidatesTags: [INTEGRATIONS_TAG],
    }),
    /** Starts the OAuth flow; the answer is Google's consent page to open in the browser. */
    connectGoogleDrive: build.mutation<{ url: string }, void>({
      query: () => ({ url: '/integrations/google-drive/connect', method: 'POST' }),
    }),
    updateGoogleDrive: build.mutation<FolderExportOverview, UpdateFolderExportRequest>({
      query: (body) => ({ url: '/integrations/google-drive', method: 'PATCH', body }),
      invalidatesTags: [INTEGRATIONS_TAG],
    }),
    disconnectGoogleDrive: build.mutation<void, void>({
      query: () => ({ url: '/integrations/google-drive', method: 'DELETE' }),
      invalidatesTags: [INTEGRATIONS_TAG],
    }),
    exportToGoogleDrive: build.mutation<{ url: string | null }, string>({
      query: (recordingId) => ({ url: `/integrations/google-drive/export/${recordingId}`, method: 'POST' }),
      invalidatesTags: [INTEGRATIONS_TAG],
    }),
    /** Starts the OAuth flow; the answer is Microsoft's consent page to open in the browser. */
    connectOneDrive: build.mutation<{ url: string }, void>({
      query: () => ({ url: '/integrations/onedrive/connect', method: 'POST' }),
    }),
    updateOneDrive: build.mutation<FolderExportOverview, UpdateFolderExportRequest>({
      query: (body) => ({ url: '/integrations/onedrive', method: 'PATCH', body }),
      invalidatesTags: [INTEGRATIONS_TAG],
    }),
    disconnectOneDrive: build.mutation<void, void>({
      query: () => ({ url: '/integrations/onedrive', method: 'DELETE' }),
      invalidatesTags: [INTEGRATIONS_TAG],
    }),
    exportToOneDrive: build.mutation<{ url: string | null }, string>({
      query: (recordingId) => ({ url: `/integrations/onedrive/export/${recordingId}`, method: 'POST' }),
      invalidatesTags: [INTEGRATIONS_TAG],
    }),
  }),
});

export const {
  useGetIntegrationsQuery,
  useConnectNotionMutation,
  useGetNotionPagesQuery,
  useUpdateNotionMutation,
  useDisconnectNotionMutation,
  useExportToNotionMutation,
  useConnectGoogleDriveMutation,
  useUpdateGoogleDriveMutation,
  useDisconnectGoogleDriveMutation,
  useExportToGoogleDriveMutation,
  useConnectOneDriveMutation,
  useUpdateOneDriveMutation,
  useDisconnectOneDriveMutation,
  useExportToOneDriveMutation,
} = integrationsApi;
