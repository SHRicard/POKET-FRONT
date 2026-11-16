import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';

import { Button } from './button';
import { Chip } from './chip';
import { Sheet } from './sheet';
import { TextField } from './text-field';
import { ThemedText } from './themed-text';

interface PromptFormProps {
  initialValue?: string;
  placeholder?: string;
  multiline?: boolean;
  maxLength?: number;
  confirmLabel?: string;
  /** Quick values shown as chips under the field; tapping one fills it in. */
  suggestions?: readonly string[];
  suggestionsLabel?: string;
  onSubmit: (value: string) => void;
  onClose: () => void;
}

interface PromptSheetProps extends PromptFormProps {
  visible: boolean;
  title: string;
}

function PromptForm({
  initialValue = '',
  placeholder,
  multiline,
  maxLength,
  confirmLabel = strings.common.save,
  suggestions = [],
  suggestionsLabel,
  onSubmit,
  onClose,
}: PromptFormProps) {
  const [value, setValue] = useState(initialValue);
  const trimmed = value.trim();

  const submit = () => {
    if (trimmed.length === 0) return;
    onClose();
    onSubmit(trimmed);
  };

  return (
    <>
      <TextField
        autoFocus
        value={value}
        onChangeText={setValue}
        placeholder={placeholder}
        multiline={multiline}
        maxLength={maxLength}
        returnKeyType={multiline ? 'default' : 'done'}
        onSubmitEditing={multiline ? undefined : submit}
      />
      {suggestions.length > 0 && (
        <View style={styles.suggestions}>
          {suggestionsLabel && (
            <ThemedText type="caption" themeColor="textSecondary">
              {suggestionsLabel}
            </ThemedText>
          )}
          <View style={styles.chips}>
            {suggestions.map((suggestion) => (
              <Chip
                key={suggestion}
                label={suggestion}
                tone="accent"
                selected={suggestion === trimmed}
                onPress={() => setValue(suggestion)}
              />
            ))}
          </View>
        </View>
      )}
      <View style={styles.actions}>
        <Button label={strings.common.cancel} variant="secondary" onPress={onClose} style={styles.action} />
        <Button label={confirmLabel} onPress={submit} disabled={trimmed.length === 0} style={styles.action} />
      </View>
    </>
  );
}

/** Bottom sheet asking for a single text value (rename, add tag, edit text...). */
export function PromptSheet({ visible, title, onClose, ...formProps }: PromptSheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {/* The form mounts with the sheet so its draft resets every time it opens. */}
      {visible && <PromptForm onClose={onClose} {...formProps} />}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.two },
  suggestions: { gap: Spacing.one, marginTop: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  action: { flex: 1 },
});
