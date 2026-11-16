import * as Crypto from 'expo-crypto';

import { getErrorMessage } from '@/shared/api';
import { confirm, notify } from '@/shared/lib/confirm';
import { strings } from '@/shared/strings';
import type { ActionItem } from '@/shared/types/api';

import {
  useCreateActionItemMutation,
  useDeleteActionItemMutation,
  useUpdateActionItemMutation,
} from '../api/tasks-api';
import type { TaskChanges } from '../types';

const TEMP_ID_PREFIX = 'tmp_';

function reportFailure(error: unknown): void {
  notify(strings.errors.actionFailed, getErrorMessage(error));
}

/** Task mutations (all optimistic); failures are rolled back and shown to the user. */
export function useTaskActions(recordingId?: string) {
  const [createItem] = useCreateActionItemMutation();
  const [updateItem] = useUpdateActionItemMutation();
  const [deleteItem] = useDeleteActionItemMutation();

  const add = async (text: string, dueDateTime?: string | null) => {
    const result = await createItem({
      text,
      due_date_time: dueDateTime ?? undefined,
      recording_id: recordingId,
      client_temp_id: `${TEMP_ID_PREFIX}${Crypto.randomUUID()}`,
    });
    if (result.error) reportFailure(result.error);
  };

  const toggle = async (item: ActionItem) => {
    const result = await updateItem({ id: item.id, is_completed: !item.is_completed });
    if (result.error) reportFailure(result.error);
  };

  const edit = async (item: ActionItem, changes: TaskChanges) => {
    const result = await updateItem({ id: item.id, ...changes });
    if (result.error) reportFailure(result.error);
  };

  const remove = async (item: ActionItem) => {
    const accepted = await confirm({
      title: strings.tasks.deleteConfirm,
      message: item.text,
      confirmLabel: strings.common.delete,
      destructive: true,
    });
    if (!accepted) return;
    const result = await deleteItem(item.id);
    if (result.error) reportFailure(result.error);
  };

  return { add, toggle, edit, remove };
}
