import { useState } from 'react';
import {
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';

import { strings } from '@/shared/strings';
import { MinTouchSize, Radius, useTheme } from '@/shared/theme';

import { SEEK_ACCESSIBILITY_STEP_SECONDS } from '../constants';

interface SeekBarProps {
  /** Seconds. */
  position: number;
  duration: number;
  disabled?: boolean;
  onSeek: (seconds: number) => void;
}

const TRACK_HEIGHT = 4;
const THUMB_SIZE = 14;
const PERCENT = 100;
const ACCESSIBILITY_ACTIONS = [{ name: 'increment' }, { name: 'decrement' }] as const;

/** Draggable progress bar. The seek is committed when the finger is released. */
export function SeekBar({ position, duration, disabled = false, onSeek }: SeekBarProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [dragFraction, setDragFraction] = useState<number | null>(null);

  const canSeek = !disabled && duration > 0 && width > 0;
  const playedFraction = duration > 0 ? Math.min(1, Math.max(0, position / duration)) : 0;
  const fraction = dragFraction ?? playedFraction;

  const fractionFromEvent = (event: GestureResponderEvent) =>
    Math.min(1, Math.max(0, event.nativeEvent.locationX / width));

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const onRelease = (event: GestureResponderEvent) => {
    onSeek(fractionFromEvent(event) * duration);
    setDragFraction(null);
  };

  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    const direction = event.nativeEvent.actionName === 'increment' ? 1 : -1;
    onSeek(position + direction * SEEK_ACCESSIBILITY_STEP_SECONDS);
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={strings.player.seek}
      accessibilityValue={{ min: 0, max: Math.round(duration), now: Math.round(position) }}
      accessibilityActions={ACCESSIBILITY_ACTIONS}
      onAccessibilityAction={onAccessibilityAction}
      onLayout={onLayout}
      onStartShouldSetResponder={() => canSeek}
      onMoveShouldSetResponder={() => canSeek}
      onResponderGrant={(event) => setDragFraction(fractionFromEvent(event))}
      onResponderMove={(event) => setDragFraction(fractionFromEvent(event))}
      onResponderRelease={onRelease}
      onResponderTerminate={() => setDragFraction(null)}
      style={styles.touchArea}>
      {/* Children ignore touches so `locationX` is always relative to the bar itself. */}
      <View pointerEvents="none" style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
        <View
          style={[styles.fill, { backgroundColor: theme.accent, width: `${fraction * PERCENT}%` }]}
        />
      </View>
      <View
        pointerEvents="none"
        style={[
          styles.thumb,
          { backgroundColor: theme.accent, left: fraction * Math.max(0, width - THUMB_SIZE) },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  touchArea: { height: MinTouchSize, justifyContent: 'center' },
  track: { height: TRACK_HEIGHT, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: TRACK_HEIGHT },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: Radius.pill,
  },
});
