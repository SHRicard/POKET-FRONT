import type { LucideIcon } from '@/shared/icons';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { IconSize, MinTouchSize, Radius, useTheme, type ThemeColor } from '@/shared/theme';

interface IconButtonProps {
  icon: LucideIcon;
  /** Required: icon-only buttons have no visible text for screen readers. */
  accessibilityLabel: string;
  onPress: () => void;
  color?: ThemeColor;
  size?: number;
  /** Draws a round background behind the icon. */
  filled?: boolean;
  /** Fills the icon shape itself (e.g. an active "favorite" star). */
  solid?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const DISABLED_OPACITY = 0.4;
const PRESSED_OPACITY = 0.6;
const HIT_SLOP = 4;

function resolveOpacity(disabled: boolean, pressed: boolean): number {
  if (disabled) return DISABLED_OPACITY;
  return pressed ? PRESSED_OPACITY : 1;
}

export function IconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  color = 'text',
  size = IconSize.large,
  filled = false,
  solid = false,
  disabled = false,
  style,
}: IconButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={HIT_SLOP}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        filled && { backgroundColor: theme.backgroundElement },
        { opacity: resolveOpacity(disabled, pressed) },
        style,
      ]}>
      <Icon color={theme[color]} size={size} fill={solid ? theme[color] : 'none'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: MinTouchSize,
    height: MinTouchSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
});
