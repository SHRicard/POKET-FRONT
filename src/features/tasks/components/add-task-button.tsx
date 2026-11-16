import { Plus } from '@/shared/icons';
import { Pressable, StyleSheet } from 'react-native';

import { strings } from '@/shared/strings';
import { IconSize, MinTouchSize, Radius, useTheme } from '@/shared/theme';

const PRESSED_OPACITY = 0.8;
const PLUS_STROKE_WIDTH = 2.5;

interface AddTaskButtonProps {
  onPress: () => void;
}

/** Square accent "+" button that adds a task. */
export function AddTaskButton({ onPress }: AddTaskButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.tasks.addAction}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.accent },
        pressed && { opacity: PRESSED_OPACITY },
      ]}>
      <Plus color={theme.onAccent} size={IconSize.medium} strokeWidth={PLUS_STROKE_WIDTH} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: MinTouchSize,
    height: MinTouchSize,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
