import { Pressable, StyleSheet } from 'react-native';

import { MinTouchSize, Radius, useTheme } from '@/shared/theme';

import { getInitials } from '@/shared/lib/initials';

import { ThemedText } from './themed-text';

interface AvatarProps {
  /** Full name or email; the initials are derived from it. */
  name: string;
  accessibilityLabel: string;
  onPress: () => void;
}

const PRESSED_OPACITY = 0.75;

/** Round button with the user's initials. */
export function Avatar({ name, accessibilityLabel, onPress }: AvatarProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.circle,
        { backgroundColor: theme.accentSoft, opacity: pressed ? PRESSED_OPACITY : 1 },
      ]}>
      <ThemedText type="smallBold" themeColor="accent">
        {getInitials(name)}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: MinTouchSize,
    height: MinTouchSize,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
