import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { TextField } from '@/shared/ui';

import { AddTaskButton } from './add-task-button';

interface AddTaskFieldProps {
  onAdd: (text: string) => void;
}

/** Inline "new task" field, used inside a recording (the Tareas tab uses the header button). */
export function AddTaskField({ onAdd }: AddTaskFieldProps) {
  const [text, setText] = useState('');
  const trimmed = text.trim();

  const submit = () => {
    if (trimmed.length === 0) return;
    onAdd(trimmed);
    setText('');
  };

  return (
    <View style={styles.row}>
      <View style={styles.field}>
        <TextField
          value={text}
          onChangeText={setText}
          placeholder={strings.tasks.addPlaceholder}
          returnKeyType="done"
          onSubmitEditing={submit}
          submitBehavior="submit"
        />
      </View>
      <AddTaskButton onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  field: { flex: 1 },
});
