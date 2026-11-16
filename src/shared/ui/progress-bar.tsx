import { StyleSheet, View } from 'react-native';

import { Radius, useTheme } from '@/shared/theme';

interface ProgressBarProps {
  /** Fraction between 0 and 1. */
  progress: number;
  accessibilityLabel: string;
  /** Fill color; the theme accent by default. */
  color?: string;
}

const BAR_HEIGHT = 4;
const PERCENT = 100;

export function ProgressBar({ progress, accessibilityLabel, color }: ProgressBarProps) {
  const theme = useTheme();
  const percent = Math.round(Math.min(1, Math.max(0, progress)) * PERCENT);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: PERCENT, now: percent }}
      style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
      <View style={[styles.fill, { backgroundColor: color ?? theme.accent, width: `${percent}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: BAR_HEIGHT, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: BAR_HEIGHT, borderRadius: Radius.pill },
});
