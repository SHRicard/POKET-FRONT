import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { parseDateInput, toDateInputValue } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { Button, Chip, Sheet, TextField } from '@/shared/ui';
import type { ActionItem } from '@/shared/types/api';

import { dueDatePresets } from '../model/due-date';
import type { TaskChanges } from '../types';

interface TaskFormProps {
  initialText: string;
  initialDueDate: string;
  submitLabel: string;
  onSubmit: (changes: TaskChanges) => void;
  onClose: () => void;
}

/** Text + due date form shared by "Nueva tarea" and "Editar tarea". */
function TaskForm({ initialText, initialDueDate, submitLabel, onSubmit, onClose }: TaskFormProps) {
  const [text, setText] = useState(initialText);
  const [dueDate, setDueDate] = useState(initialDueDate);
  const [dateError, setDateError] = useState<string | null>(null);
  const trimmedText = text.trim();

  const changeDueDate = (value: string) => {
    setDueDate(value);
    setDateError(null);
  };

  const submit = () => {
    if (trimmedText.length === 0) return;
    const hasDate = dueDate.trim().length > 0;
    const parsed = hasDate ? parseDateInput(dueDate) : null;
    if (hasDate && !parsed) {
      setDateError(strings.tasks.dueDateInvalid);
      return;
    }
    onClose();
    onSubmit({ text: trimmedText, due_date_time: parsed ? parsed.toISOString() : null });
  };

  return (
    <>
      <TextField
        label={strings.tasks.textLabel}
        value={text}
        onChangeText={setText}
        placeholder={strings.tasks.addPlaceholder}
        multiline
        autoFocus
      />
      <TextField
        label={strings.tasks.dueDate}
        value={dueDate}
        onChangeText={changeDueDate}
        placeholder={strings.tasks.dueDatePlaceholder}
        error={dateError}
        keyboardType="numbers-and-punctuation"
        autoCapitalize="none"
      />
      <View style={styles.presets}>
        {dueDatePresets().map((preset) => (
          <Chip
            key={preset.label}
            label={preset.label}
            selected={preset.value === dueDate}
            onPress={() => changeDueDate(preset.value)}
          />
        ))}
      </View>
      <Button label={submitLabel} onPress={submit} disabled={trimmedText.length === 0} />
    </>
  );
}

interface TaskEditorSheetProps {
  item: ActionItem | null;
  onSave: (item: ActionItem, changes: TaskChanges) => void;
  onClose: () => void;
}

/** Edits the text and due date of a task. */
export function TaskEditorSheet({ item, onSave, onClose }: TaskEditorSheetProps) {
  return (
    <Sheet visible={item !== null} onClose={onClose} title={strings.tasks.editTitle}>
      {item && (
        <TaskForm
          initialText={item.text}
          initialDueDate={item.due_date_time ? toDateInputValue(new Date(item.due_date_time)) : ''}
          submitLabel={strings.common.save}
          onSubmit={(changes) => onSave(item, changes)}
          onClose={onClose}
        />
      )}
    </Sheet>
  );
}

interface NewTaskSheetProps {
  visible: boolean;
  onCreate: (changes: TaskChanges) => void;
  onClose: () => void;
}

/** Creates a task with its text and an optional due date. */
export function NewTaskSheet({ visible, onCreate, onClose }: NewTaskSheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title={strings.tasks.newTaskTitle}>
      {visible && (
        <TaskForm
          initialText=""
          initialDueDate=""
          submitLabel={strings.tasks.createAction}
          onSubmit={onCreate}
          onClose={onClose}
        />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
