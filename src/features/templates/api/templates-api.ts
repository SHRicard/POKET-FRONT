import { api, LIST_ID } from '@/shared/api';
import type { Template, TemplateDraft } from '@/shared/types/api';

const TEMPLATE_LIST_TAG = { type: 'Template', id: LIST_ID } as const;

const templatesApi = api.injectEndpoints({
  endpoints: (build) => ({
    getTemplates: build.query<Template[], void>({
      query: () => '/templates',
      providesTags: [TEMPLATE_LIST_TAG],
    }),
    createTemplate: build.mutation<Template, TemplateDraft>({
      query: (body) => ({ url: '/custom-templates', method: 'POST', body }),
      invalidatesTags: [TEMPLATE_LIST_TAG],
    }),
    updateTemplate: build.mutation<Template, { id: string; draft: Partial<TemplateDraft> }>({
      query: ({ id, draft }) => ({ url: `/custom-templates/${id}`, method: 'PATCH', body: draft }),
      invalidatesTags: [TEMPLATE_LIST_TAG],
    }),
    deleteTemplate: build.mutation<void, string>({
      query: (id) => ({ url: `/custom-templates/${id}`, method: 'DELETE' }),
      invalidatesTags: [TEMPLATE_LIST_TAG],
    }),
  }),
});

export const {
  useGetTemplatesQuery,
  useCreateTemplateMutation,
  useUpdateTemplateMutation,
  useDeleteTemplateMutation,
} = templatesApi;
