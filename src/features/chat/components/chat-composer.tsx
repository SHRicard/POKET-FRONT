import { ArrowUp, Square } from '@/shared/icons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';

interface ChatComposerProps {
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}

const INPUT_MAX_HEIGHT = 120;
const INPUT_FONT_SIZE = 16;
const ACTION_SIZE = 36;
const PILL_MIN_HEIGHT = 48;
const PRESSED_OPACITY = 0.75;

/** Message input with the send / stop button inside the same rounded field. */
export function ChatComposer({ isStreaming, onSend, onStop }: ChatComposerProps) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const trimmed = text.trim();
  const canSend = trimmed.length > 0 && !isStreaming;

  const submit = () => {
    if (!canSend) return;
    onSend(trimmed);
    setText('');
  };

  const actionBackground = isStreaming ? theme.danger : canSend ? theme.accent : theme.backgroundSelected;
  const ActionIcon = isStreaming ? Square : ArrowUp;

  return (
    <View style={[styles.bar, { borderTopColor: theme.border, backgroundColor: theme.background }]}>
      <View style={[styles.pill, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
        <TextInput
          accessibilityLabel={strings.chat.placeholder}
          value={text}
          onChangeText={setText}
          placeholder={strings.chat.placeholder}
          placeholderTextColor={theme.textSecondary}
          multiline
          style={[styles.input, { color: theme.text }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isStreaming ? strings.chat.stop : strings.common.send}
          accessibilityState={{ disabled: !isStreaming && !canSend }}
          disabled={!isStreaming && !canSend}
          onPress={isStreaming ? onStop : submit}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: actionBackground, opacity: pressed ? PRESSED_OPACITY : 1 },
          ]}>
          <ActionIcon
            color={isStreaming || canSend ? theme.onAccent : theme.textSecondary}
            fill={isStreaming ? theme.onAccent : 'none'}
            size={isStreaming ? IconSize.small : IconSize.medium}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pill: {
    minHeight: PILL_MIN_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one + Spacing.half,
    paddingVertical: Spacing.one + Spacing.half,
    borderRadius: Radius.large,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    maxHeight: INPUT_MAX_HEIGHT,
    paddingVertical: Spacing.two,
    fontSize: INPUT_FONT_SIZE,
  },
  action: {
    width: ACTION_SIZE,
    height: ACTION_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
