import type { ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/shared/theme';

import { TAB_BAR_HEIGHT } from './animated-tab-bar';
import { useSpotlightTarget } from './spotlight';

/** Diameter of the round floating buttons. */
const FLOATING_BUTTON_SIZE = 60;
/** Gap kept between the button and the screen edges / tab bar. */
const EDGE_MARGIN = Spacing.three;
/** Movement (px) before a touch becomes a drag instead of a tap. */
const DRAG_THRESHOLD = 6;
/** How far the release velocity throws the button before it snaps to a side. */
const THROW_FACTOR = 0.12;
const DRAG_SCALE = 1.1;
const PRESS_SCALE = 0.92;
const SNAP_SPRING = { damping: 16, stiffness: 170, mass: 0.8 } as const;
const PRESS_MS = 90;

function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(max, Math.max(min, value));
}

interface DraggableFloatingButtonProps {
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
  backgroundColor: string;
  /** Starting height above the tab bar (px), so several buttons can start stacked. */
  initialLift: number;
  /** Optional ring color drawn around the button (e.g. a connection state). */
  borderColor?: string;
  /** Spotlight target id for the guided walkthrough. */
  spotlightId?: string;
  children: ReactNode;
}

/**
 * Round button that floats over every tab. Drag it anywhere: on release it glides to the nearest
 * side. Render it inside a full-screen parent: it measures that parent to know its bounds.
 */
export function DraggableFloatingButton({
  accessibilityLabel,
  accessibilityHint,
  onPress,
  backgroundColor,
  initialLift,
  borderColor,
  spotlightId,
  children,
}: DraggableFloatingButtonProps) {
  const spotlightRef = useSpotlightTarget(spotlightId);
  const insets = useSafeAreaInsets();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const scale = useSharedValue(1);
  const bounds = useSharedValue({ minX: 0, maxX: 0, minY: 0, maxY: 0 });
  const isPlaced = useSharedValue(false);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    const next = {
      minX: EDGE_MARGIN,
      maxX: width - FLOATING_BUTTON_SIZE - EDGE_MARGIN,
      minY: insets.top + EDGE_MARGIN,
      maxY: height - TAB_BAR_HEIGHT - insets.bottom - FLOATING_BUTTON_SIZE - EDGE_MARGIN,
    };
    // The first layout pass can report a partial size: wait for one with room for the button.
    if (next.maxY <= next.minY || next.maxX <= next.minX) return;
    bounds.set(next);
    if (!isPlaced.get()) {
      x.set(next.maxX);
      y.set(clamp(next.maxY - initialLift, next.minY, next.maxY));
      isPlaced.set(true);
    } else {
      // Keep it on screen after a rotation or a size change.
      x.set(x.get() < (next.minX + next.maxX) / 2 ? next.minX : next.maxX);
      y.set(clamp(y.get(), next.minY, next.maxY));
    }
  };

  const pan = usePanGesture({
    minDistance: DRAG_THRESHOLD,
    onActivate: () => {
      'worklet';
      scale.set(withSpring(DRAG_SCALE, SNAP_SPRING));
    },
    onUpdate: (event) => {
      'worklet';
      const { minX, maxX, minY, maxY } = bounds.get();
      x.set(clamp(x.get() + event.changeX, minX, maxX));
      y.set(clamp(y.get() + event.changeY, minY, maxY));
    },
    onDeactivate: (event) => {
      'worklet';
      const { minX, maxX, minY, maxY } = bounds.get();
      const thrownX = x.get() + event.velocityX * THROW_FACTOR;
      const thrownY = y.get() + event.velocityY * THROW_FACTOR;
      x.set(withSpring(thrownX < (minX + maxX) / 2 ? minX : maxX, SNAP_SPRING));
      y.set(withSpring(clamp(thrownY, minY, maxY), SNAP_SPRING));
      scale.set(withSpring(1, SNAP_SPRING));
    },
  });

  const tap = useTapGesture({
    runOnJS: true,
    onBegin: () => {
      scale.set(withTiming(PRESS_SCALE, { duration: PRESS_MS }));
    },
    onActivate: onPress,
    onFinalize: () => {
      scale.set(withSpring(1, SNAP_SPRING));
    },
  });

  const gesture = useCompetingGestures(pan, tap);

  const buttonStyle = useAnimatedStyle(() => ({
    opacity: isPlaced.get() ? 1 : 0,
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none" onLayout={onLayout}>
      <GestureDetector gesture={gesture}>
        <Animated.View
          accessible
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={accessibilityHint}
          onAccessibilityTap={onPress}
          style={[
            styles.button,
            { backgroundColor, shadowColor: backgroundColor },
            borderColor !== undefined && { borderColor, borderWidth: BORDER_WIDTH },
            buttonStyle,
          ]}>
          {children}
          {/* Plain host view over the button, so the walkthrough can measure it. */}
          <View ref={spotlightRef} collapsable={false} pointerEvents="none" style={StyleSheet.absoluteFill} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const BORDER_WIDTH = 2;

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: FLOATING_BUTTON_SIZE,
    height: FLOATING_BUTTON_SIZE,
    borderRadius: FLOATING_BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
});
