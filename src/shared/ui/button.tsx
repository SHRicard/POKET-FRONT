import type { LucideIcon } from '@/shared/icons';
import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { IconSize, MinTouchSize, Radius, Spacing, useTheme, type Theme } from '@/shared/theme';

import { ThemedText } from './themed-text';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'destructive' | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const DISABLED_OPACITY = 0.5;
const PRESSED_OPACITY = 0.75;
const COMPACT_HEIGHT = 36;

function variantColors(variant: ButtonVariant, theme: Theme): { background: string; foreground: string } {
  switch (variant) {
    case 'primary':
      return { background: theme.accent, foreground: theme.onAccent };
    case 'danger':
      return { background: theme.dangerSoft, foreground: theme.danger };
    case 'destructive':
      return { background: theme.danger, foreground: theme.onAccent };
    case 'ghost':
      return { background: 'transparent', foreground: theme.accent };
    case 'secondary':
      return { background: theme.backgroundElement, foreground: theme.text };
  }
}

function resolveOpacity(disabled: boolean, pressed: boolean): number {
  if (disabled) return DISABLED_OPACITY;
  return pressed ? PRESSED_OPACITY : 1;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon: Icon,
  loading = false,
  disabled = false,
  compact = false,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const theme = useTheme();
  const { background, foreground } = variantColors(variant, theme);
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        { backgroundColor: background, opacity: resolveOpacity(isDisabled, pressed) },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={foreground} size="small" />
      ) : (
        Icon && <Icon color={foreground} size={IconSize.medium} />
      )}
      <ThemedText type="smallBold" style={{ color: foreground }} numberOfLines={1}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: MinTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
  },
  compact: { minHeight: COMPACT_HEIGHT, paddingHorizontal: Spacing.two + Spacing.one },
});
