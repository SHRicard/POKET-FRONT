import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { strings } from '@/shared/strings';
import { Radius, Spacing, useTheme } from '@/shared/theme';

const DOT_SIZE = 8;
const DOT_COUNT = 3;
const STEP_MS = 300;
const MIN_OPACITY = 0.3;

function Dot({ index }: { index: number }) {
  const theme = useTheme();
  const opacity = useSharedValue(MIN_OPACITY);

  useEffect(() => {
    opacity.set(
      withDelay(
        index * STEP_MS,
        withRepeat(
          withSequence(withTiming(1, { duration: STEP_MS }), withTiming(MIN_OPACITY, { duration: STEP_MS })),
          -1,
        ),
      ),
    );
  }, [index, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return <Animated.View style={[styles.dot, { backgroundColor: theme.textSecondary }, style]} />;
}

/** Three pulsing dots shown while the assistant has not produced its first token. */
export function TypingIndicator() {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={strings.chat.thinking}>
      {Array.from({ length: DOT_COUNT }, (_, index) => (
        <Dot key={index} index={index} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.two },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: Radius.pill },
});
