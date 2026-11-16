import { api, LIST_ID } from '@/shared/api';
import { MAX_PAGE_SIZE } from '@/shared/lib/constants';
import type { AppDispatch, RootState } from '@/shared/store';
import type {
  ActionItem,
  ActionItemsFilter,
  CreateActionItemRequest,
  Page,
  Recording,
  RecordingDetail,
  UpdateActionItemRequest,
} from '@/shared/types/api';

import { removeFromList, upsertInList } from '../model/action-items';

const ACTION_ITEM_LIST_TAG = { type: 'ActionItem', id: LIST_ID } as const;
const LIST_ENDPOINT = 'listActionItems';

type ListRecipe = (list: ActionItem[], filter: ActionItemsFilter) => void;

const tasksApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Returns the first page only (up to `MAX_PAGE_SIZE` items per filter). */
    listActionItems: build.query<ActionItem[], ActionItemsFilter>({
      query: (filter) => ({
        url: '/global-action-items',
        params: { ...filter, limit: MAX_PAGE_SIZE },
      }),
      transformResponse: (page: Page<ActionItem>) => page.items,
      providesTags: [ACTION_ITEM_LIST_TAG],
    }),
    /** Title and date of the recording a group of tasks comes from (shares the recording's cache tag). */
    getTaskSource: build.query<Pick<Recording, 'id' | 'title' | 'recorded_at'>, string>({
      query: (id) => `/recordings/${id}`,
      transformResponse: ({ recording }: RecordingDetail) => ({
        id: recording.id,
        title: recording.title,
        recorded_at: recording.recorded_at,
      }),
      providesTags: (_result, _error, id) => [{ type: 'Recording', id }],
    }),
    createActionItem: build.mutation<ActionItem, CreateActionItemRequest>({
      query: (body) => ({ url: '/global-action-items', method: 'POST', body }),
      // Optimistic creation: the item shows up immediately under its `client_temp_id`
      // and is swapped for the real one when the backend answers.
      async onQueryStarted(request, { dispatch, getState, queryFulfilled }) {
        const now = new Date().toISOString();
        const tempItem: ActionItem = {
          id: request.client_temp_id,
          client_temp_id: request.client_temp_id,
          text: request.text,
          recording_id: request.recording_id,
          due_date_time: request.due_date_time,
          is_completed: false,
          origin: 'manual',
          created_at: now,
          updated_at: now,
        };
        const patches = patchCachedLists(dispatch, getState, (list, filter) =>
          upsertInList(list, tempItem, filter),
        );
        try {
          const { data } = await queryFulfilled;
          patchCachedLists(dispatch, getState, (list, filter) => {
            removeFromList(list, request.client_temp_id);
            upsertInList(list, data, filter);
          });
        } catch {
          // The mutation result already carries the error for the UI; only undo the patch here.
          patches.forEach((patch) => patch.undo());
        }
      },
    }),
    updateActionItem: build.mutation<ActionItem, UpdateActionItemRequest>({
      query: ({ id, ...body }) => ({ url: `/global-action-items/${id}`, method: 'PATCH', body }),
      async onQueryStarted({ id, ...changes }, { dispatch, getState, queryFulfilled }) {
        const current = findCachedItem(getState, id);
        const { due_date_time: dueDate, ...rest } = changes;
        const optimistic: ActionItem | null = current && {
          ...current,
          ...rest,
          due_date_time: dueDate === undefined ? current.due_date_time : (dueDate ?? undefined),
        };
        const patches = optimistic
          ? patchCachedLists(dispatch, getState, (list, filter) => upsertInList(list, optimistic, filter))
          : [];
        try {
          const { data } = await queryFulfilled;
          patchCachedLists(dispatch, getState, (list, filter) => upsertInList(list, data, filter));
        } catch {
          // The mutation result already carries the error for the UI; only undo the patch here.
          patches.forEach((patch) => patch.undo());
        }
      },
    }),
    deleteActionItem: build.mutation<void, string>({
      query: (id) => ({ url: `/global-action-items/${id}`, method: 'DELETE' }),
      async onQueryStarted(id, { dispatch, getState, queryFulfilled }) {
        const patches = patchCachedLists(dispatch, getState, (list) => removeFromList(list, id));
        try {
          await queryFulfilled;
        } catch {
          // The mutation result already carries the error for the UI; only undo the patch here.
          patches.forEach((patch) => patch.undo());
        }
      },
    }),
  }),
});

/** Filters of every action-item list currently in the cache. */
function cachedListFilters(getState: () => unknown): ActionItemsFilter[] {
  return tasksApi.util
    .selectInvalidatedBy(getState() as RootState, [ACTION_ITEM_LIST_TAG])
    .filter((entry) => entry.endpointName === LIST_ENDPOINT)
    .map((entry) => entry.originalArgs as ActionItemsFilter);
}

/** Applies `recipe` to every cached list; the returned patches can be undone. */
function patchCachedLists(dispatch: AppDispatch, getState: () => unknown, recipe: ListRecipe) {
  return cachedListFilters(getState).map((filter) =>
    dispatch(tasksApi.util.updateQueryData(LIST_ENDPOINT, filter, (list) => recipe(list, filter))),
  );
}

function findCachedItem(getState: () => unknown, id: string): ActionItem | null {
  const state = getState() as RootState;
  for (const filter of cachedListFilters(getState)) {
    const list = tasksApi.endpoints.listActionItems.select(filter)(state).data ?? [];
    const found = list.find((item) => item.id === id);
    if (found) return found;
  }
  return null;
}

export const {
  useListActionItemsQuery,
  useGetTaskSourceQuery,
  useCreateActionItemMutation,
  useUpdateActionItemMutation,
  useDeleteActionItemMutation,
} = tasksApi;
