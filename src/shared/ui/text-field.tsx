import type { LucideIcon } from '@/shared/icons';
import { useState, type ReactNode, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';

import { ThemedText } from './themed-text';

export interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string | null;
  /** Shows the error state (red border and icon) without a message, e.g. after a server error. */
  invalid?: boolean;
  /** Icon drawn at the start of the input. */
  icon?: LucideIcon;
  /** Element drawn at the end of the input (e.g. a visibility toggle). */
  trailing?: ReactNode;
  ref?: Ref<TextInputInstance>;
}

const MULTILINE_MIN_HEIGHT = 96;
const INPUT_FONT_SIZE = 16;
const FOCUSED_BORDER_WIDTH = 1.5;

/** Themed text input with an optional label, icons, focus highlight and inline validation error. */
export function TextField({
  label,
  error,
  invalid = false,
  icon: Icon,
  trailing,
  style,
  multiline,
  onFocus,
  onBlur,
  ref,
  ...inputProps
}: TextFieldProps) {
  const theme = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  const hasError = Boolean(error) || invalid;
  const borderColor = hasError ? theme.danger : isFocused ? theme.accent : theme.border;
  const iconColor = hasError ? theme.danger : isFocused ? theme.accent : theme.textSecondary;

  return (
    <View style={styles.container}>
      {label && (
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
      )}
      <View
        style={[
          styles.box,
          multiline && styles.multiline,
          {
            backgroundColor: hasError ? theme.dangerSoft : theme.backgroundElement,
            borderColor,
            borderWidth: isFocused || hasError ? FOCUSED_BORDER_WIDTH : StyleSheet.hairlineWidth,
          },
        ]}>
        {Icon && <Icon color={iconColor} size={IconSize.medium} style={styles.icon} />}
        <TextInput
          ref={ref}
          accessibilityLabel={label ?? inputProps.placeholder}
          accessibilityHint={error ?? undefined}
          placeholderTextColor={theme.textSecondary}
          multiline={multiline}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, multiline && styles.multilineInput, { color: theme.text }, style]}
          {...inputProps}
        />
        {trailing}
      </View>
      {error && (
        <ThemedText type="caption" themeColor="danger" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  box: {
    minHeight: MinTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  multiline: { minHeight: MULTILINE_MIN_HEIGHT, alignItems: 'flex-start' },
  icon: { flexShrink: 0 },
  input: {
    flex: 1,
    minHeight: MinTouchSize,
    paddingVertical: Spacing.two,
    fontSize: INPUT_FONT_SIZE,
  },
  multilineInput: { minHeight: MULTILINE_MIN_HEIGHT, textAlignVertical: 'top' },
});
