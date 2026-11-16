import {
  Bluetooth,
  FlaskConical,
  Power,
  RadioReceiver,
  RefreshCw,
  type LucideIcon,
} from '@/shared/icons';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { Button, ThemedText } from '@/shared/ui';

const HERO_SIZE = 88;
const RING_MAX_SCALE = 1.6;
const RING_DURATION_MS = 2400;
const RING_COUNT = 2;
const STEP_ICON_SIZE = 40;
const CONNECTOR_WIDTH = 2;
const ACTION_HEIGHT = 52;
const STEP_ICONS: readonly LucideIcon[] = [Power, Bluetooth, RefreshCw];

/** Expanding ring behind the hero icon, like a signal searching for the recorder. */
function SignalRing({ index }: { index: number }) {
  const theme = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(
        (index * RING_DURATION_MS) / RING_COUNT,
        withRepeat(withTiming(1, { duration: RING_DURATION_MS, easing: Easing.out(Easing.quad) }), -1),
      ),
    );
  }, [index, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.get(),
    transform: [{ scale: 1 + (RING_MAX_SCALE - 1) * progress.get() }],
  }));

  return <Animated.View style={[styles.ring, { borderColor: theme.accent }, style]} />;
}

function Hero() {
  const theme = useTheme();
  return (
    <View style={styles.heroArea} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: RING_COUNT }, (_, index) => (
        <SignalRing key={index} index={index} />
      ))}
      <View style={[styles.heroIcon, { backgroundColor: theme.accent }]}>
        <RadioReceiver color={theme.onAccent} size={IconSize.hero} />
      </View>
    </View>
  );
}

function Steps() {
  const theme = useTheme();
  const steps = strings.device.onboardingSteps;

  return (
    <View style={styles.steps}>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.stepsTitle}>
        {strings.device.howItWorks.toUpperCase()}
      </ThemedText>
      {steps.map((step, index) => {
        const Icon = STEP_ICONS[index] ?? RefreshCw;
        const isLast = index === steps.length - 1;
        return (
          <View key={step.title} style={styles.step}>
            <View style={styles.rail}>
              <View style={[styles.stepIcon, { backgroundColor: theme.accentSoft }]}>
                <Icon color={theme.accent} size={IconSize.medium} />
              </View>
              {!isLast && <View style={[styles.connector, { backgroundColor: theme.border }]} />}
            </View>
            <View style={[styles.stepText, !isLast && styles.stepTextSpaced]}>
              <ThemedText type="smallBold">{step.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {step.message}
              </ThemedText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

interface DeviceOnboardingProps {
  onAdd: () => void;
  onTryDemo: () => void;
}

/** Shown when no recorder is linked yet: what the tab is for, how it works and the actions. */
export function DeviceOnboarding({ onAdd, onTryDemo }: DeviceOnboardingProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Hero />
        <ThemedText type="subtitle" style={styles.centered}>
          {strings.device.emptyTitle}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
          {strings.device.emptyMessage}
        </ThemedText>
      </View>

      <Steps />

      <View style={styles.actions}>
        <Button label={strings.device.addDevice} icon={Bluetooth} onPress={onAdd} style={styles.action} />
        <Button
          label={strings.device.tryDemo}
          icon={FlaskConical}
          variant="ghost"
          onPress={onTryDemo}
          style={styles.action}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', gap: Spacing.four },
  header: { alignItems: 'center', gap: Spacing.one, paddingHorizontal: Spacing.three },
  heroArea: {
    width: HERO_SIZE * RING_MAX_SCALE,
    height: HERO_SIZE * RING_MAX_SCALE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: HERO_SIZE,
    height: HERO_SIZE,
    borderRadius: Radius.pill,
    borderWidth: CONNECTOR_WIDTH,
  },
  heroIcon: {
    width: HERO_SIZE,
    height: HERO_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: { textAlign: 'center' },
  steps: { paddingHorizontal: Spacing.two },
  stepsTitle: { letterSpacing: 1, marginBottom: Spacing.two },
  step: { flexDirection: 'row', gap: Spacing.three },
  rail: { alignItems: 'center' },
  stepIcon: {
    width: STEP_ICON_SIZE,
    height: STEP_ICON_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connector: { flex: 1, width: CONNECTOR_WIDTH, marginVertical: Spacing.one },
  stepText: { flex: 1, gap: Spacing.half, paddingTop: Spacing.one },
  stepTextSpaced: { paddingBottom: Spacing.three },
  actions: { gap: Spacing.one },
  action: { minHeight: ACTION_HEIGHT },
});
