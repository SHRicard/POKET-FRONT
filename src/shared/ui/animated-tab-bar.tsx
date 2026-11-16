import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Spacing, useTheme } from '@/shared/theme';

import { tabSpotlightId, useSpotlightTarget } from './spotlight';
import { ThemedText } from './themed-text';

/** Height of the bar without the bottom safe-area inset. */
export const TAB_BAR_HEIGHT = 58;
const BUBBLE_SIZE = 52;
/** Ring around the bubble, painted with the screen background so it looks cut out of the bar. */
const BUBBLE_RING = 5;
/** How far the bubble rises above the top edge of the bar. */
const BUBBLE_RAISE = 14;
const ICON_SIZE = 24;
const LABEL_FONT_SIZE = 10;
const LABEL_LINE_HEIGHT = 14;
/** Slightly under-damped spring: the bubble glides and settles with a soft overshoot. */
const SLIDE_SPRING = { damping: 17, stiffness: 190, mass: 0.9 } as const;
const FADE_MS = 180;
const POP_FROM_SCALE = 0.6;

interface AnimatedTabBarProps extends BottomTabBarProps {
  /** Routes rendered as an action instead of a tab (e.g. the record button), by route name. */
  actions?: Readonly<Record<string, ReactNode>>;
}

/**
 * Bottom tab bar whose raised bubble slides to the active tab and carries its icon.
 * Routes listed in `actions` keep their slot but are never focused.
 */
export function AnimatedTabBar({ state, descriptors, emitter, navigateToTab, insets, actions = {} }: AnimatedTabBarProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const routes = state.routes;
  const slotWidth = routes.length > 0 ? width / routes.length : 0;
  const focusedRoute = routes[state.index];
  const focusedOptions = focusedRoute ? descriptors[focusedRoute.key]?.options : undefined;

  const bubbleX = useSharedValue(0);
  const bubblePop = useSharedValue(1);
  const hasPlaced = useSharedValue(false);

  useEffect(() => {
    if (slotWidth === 0) return;
    const target = slotWidth * state.index + (slotWidth - BUBBLE_SIZE) / 2;
    if (!hasPlaced.get()) {
      // First layout: place the bubble without animating it in from the left edge.
      bubbleX.set(target);
      hasPlaced.set(true);
      return;
    }
    bubbleX.set(withSpring(target, SLIDE_SPRING));
    bubblePop.set(POP_FROM_SCALE);
    bubblePop.set(withSpring(1, SLIDE_SPRING));
  }, [state.index, slotWidth, bubbleX, bubblePop, hasPlaced]);

  const bubbleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: bubbleX.get() }],
  }));
  const bubbleIconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bubblePop.get() }],
  }));

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.backgroundElement,
          borderTopColor: theme.border,
          paddingBottom: insets.bottom,
          height: TAB_BAR_HEIGHT + insets.bottom,
        },
      ]}>
      {slotWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.bubble,
            { backgroundColor: theme.accent, borderColor: theme.background, shadowColor: theme.accent },
            bubbleStyle,
          ]}>
          <Animated.View style={bubbleIconStyle}>
            {focusedOptions?.tabBarIcon?.({ focused: true, color: theme.onAccent, size: ICON_SIZE })}
          </Animated.View>
        </Animated.View>
      )}

      <View style={styles.row} onLayout={onLayout} role="tablist">
        {routes.map((route, index) => {
          const action = actions[route.name];
          if (action !== undefined) {
            return (
              <View key={route.key} style={styles.slot}>
                {action}
              </View>
            );
          }

          const options = descriptors[route.key]?.options;
          const title = options?.title ?? route.name;
          const focused = index === state.index;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };

          return (
            <TabItem
              key={route.key}
              spotlightId={tabSpotlightId(route.name)}
              title={title}
              focused={focused}
              icon={options?.tabBarIcon?.({ focused, color: theme.textSecondary, size: ICON_SIZE })}
              onPress={onPress}
            />
          );
        })}
      </View>
    </View>
  );
}

interface TabItemProps {
  /** Spotlight target id (`tab:<route name>`) for the guided walkthrough. */
  spotlightId: string;
  title: string;
  focused: boolean;
  icon: ReactNode;
  onPress: () => void;
}

/** One tab: its own icon fades out while the bubble carries it, and the label turns accent. */
function TabItem({ spotlightId, title, focused, icon, onPress }: TabItemProps) {
  const spotlightRef = useSpotlightTarget(spotlightId);
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.set(withTiming(focused ? 1 : 0, { duration: FADE_MS }));
  }, [focused, progress]);

  const iconStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.get(),
    transform: [{ translateY: -progress.get() * Spacing.two }],
  }));

  return (
    <Pressable
      ref={spotlightRef}
      role="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={title}
      onPress={onPress}
      style={styles.slot}>
      <Animated.View style={iconStyle}>{icon}</Animated.View>
      <ThemedText
        numberOfLines={1}
        themeColor={focused ? 'accent' : 'textSecondary'}
        style={[styles.label, focused && styles.labelFocused]}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth },
  row: { flex: 1, flexDirection: 'row' },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.half },
  bubble: {
    position: 'absolute',
    top: -BUBBLE_RAISE,
    left: 0,
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
    borderWidth: BUBBLE_RING,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  label: { fontSize: LABEL_FONT_SIZE, lineHeight: LABEL_LINE_HEIGHT, fontWeight: 500 },
  labelFocused: { fontWeight: 700 },
});
