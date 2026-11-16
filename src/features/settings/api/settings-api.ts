import { api } from '@/shared/api';
import { store, type RootState } from '@/shared/store';
import type { Settings, SettingsPatch, UserLanguage } from '@/shared/types/api';

const settingsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getSettings: build.query<Settings, void>({
      query: () => '/settings',
      providesTags: ['Settings'],
    }),
    updateSettings: build.mutation<Settings, SettingsPatch>({
      query: (body) => ({ url: '/settings', method: 'PATCH', body }),
      // Optimistic: switches and pickers reflect the change immediately and roll back on error.
      async onQueryStarted(patch, { dispatch, queryFulfilled }) {
        const optimistic = dispatch(
          settingsApi.util.updateQueryData('getSettings', undefined, (draft) => {
            Object.assign(draft, patch);
          }),
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(settingsApi.util.upsertQueryData('getSettings', undefined, data));
        } catch {
          // The mutation result already carries the error for the UI; only undo the patch here.
          optimistic.undo();
        }
      },
    }),
    /** Stores the language on the user profile; the backend also uses it for transcripts and summaries. */
    setLanguage: build.mutation<Settings, UserLanguage>({
      query: (language) => ({ url: '/settings/language', method: 'PUT', body: { language } }),
      async onQueryStarted(_language, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(settingsApi.util.upsertQueryData('getSettings', undefined, data));
        } catch {
          // The mutation result carries the error for the UI.
        }
      },
    }),
  }),
});

export const { useGetSettingsQuery, useUpdateSettingsMutation, useSetLanguageMutation } = settingsApi;

const selectSettingsResult = settingsApi.endpoints.getSettings.select();

/** Settings currently in the cache, for code that runs outside React (e.g. the sync engine). */
export function selectCachedSettings(state: RootState): Settings | undefined {
  return selectSettingsResult(state).data;
}

/** Loads the settings (from cache when available) outside React. */
export function fetchSettings(): Promise<Settings> {
  return store.dispatch(settingsApi.endpoints.getSettings.initiate(undefined, { subscribe: false })).unwrap();
}
