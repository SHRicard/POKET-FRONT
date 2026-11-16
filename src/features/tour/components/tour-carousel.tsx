import {
  AudioLines,
  Blocks,
  Bot,
  ClipboardCheck,
  FileText,
  MessagesSquare,
  RadioReceiver,
  Settings,
  Sparkles,
  type LucideIcon,
} from '@/shared/icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { strings } from '@/shared/strings';
import { Radius, Spacing, useTheme } from '@/shared/theme';
import { BrandLogo, Button, ThemedText } from '@/shared/ui';

import { getTourSteps, pageAtOffset, type TourStep, type TourStepKey } from '../model/tour-steps';

/** The tab pages use the same icons as the tab bar. */
const STEP_ICONS: Record<TourStepKey, LucideIcon> = {
  welcome: Sparkles,
  capture: RadioReceiver,
  recordings: AudioLines,
  recording: FileText,
  tasks: ClipboardCheck,
  ask: MessagesSquare,
  connect: Blocks,
  assistants: Bot,
  settings: Settings,
};

const ART_SIZE = 140;
const HALO_SIZE = 196;
const ART_ICON_SIZE = 60;
const ART_ICON_STROKE = 1.6;
const TITLE_FONT_SIZE = 24;
const TITLE_LINE_HEIGHT = 30;
const BODY_MAX_WIDTH = 320;
const DOT_SIZE = 8;
const ACTIVE_DOT_WIDTH = 24;
/** Scale and opacity of the illustration of a neighbouring page while it slides in. */
const SIDE_SCALE = 0.75;
const SIDE_OPACITY = 0.3;

interface TourCarouselProps {
  /** Finished ("Empezar") or skipped ("No, gracias"): both mark the tour as done. */
  onDone: () => void;
}

/** Full-screen welcome carousel: what the app does, its tabs and its connections. Pages slide natively; dots follow the finger. */
export function TourCarousel({ onDone }: TourCarouselProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const steps = getTourSteps();
  const [page, setPage] = useState(0);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollX = useSharedValue(0);
  const isLast = page === steps.length - 1;

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.set(event.contentOffset.x);
  });

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    setPage(pageAtOffset(event.nativeEvent.contentOffset.x, width, steps.length));

  const next = () => {
    if (isLast) {
      onDone();
      return;
    }
    const target = page + 1;
    scrollRef.current?.scrollTo({ x: target * width, animated: true });
    setPage(target);
  };

  return (
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      // Only "Siguiente" / "No, gracias" leave the tour: the back button is ignored.
      onRequestClose={() => undefined}>
      <View
        accessibilityViewIsModal
        accessibilityLabel={strings.tour.dialogLabel}
        style={[
          styles.container,
          { backgroundColor: theme.background, paddingTop: insets.top, paddingBottom: insets.bottom + Spacing.three },
        ]}>
        <View style={styles.top}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.tour.skip}
            onPress={onDone}
            hitSlop={Spacing.two}
            style={({ pressed }) => [styles.skip, pressed && styles.pressed]}>
            <ThemedText type="smallBold">
              {strings.tour.skip}
            </ThemedText>
          </Pressable>
        </View>
        <View style={styles.logo}>
          <BrandLogo />
        </View>

        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onMomentumScrollEnd={onMomentumEnd}
          style={styles.pages}>
          {steps.map((step, index) => (
            <TourPage key={step.key} step={step} index={index} total={steps.length} width={width} scrollX={scrollX} />
          ))}
        </Animated.ScrollView>

        <View style={styles.bottom}>
          <View style={styles.dots} importantForAccessibility="no-hide-descendants">
            {steps.map((step, index) => (
              <Dot key={step.key} index={index} width={width} scrollX={scrollX} />
            ))}
          </View>
          <Button label={isLast ? strings.tour.finish : strings.tour.next} onPress={next} style={styles.nextButton} />
        </View>
      </View>
    </Modal>
  );
}

interface TourPageProps {
  step: TourStep;
  index: number;
  total: number;
  width: number;
  scrollX: SharedValue<number>;
}

function TourPage({ step, index, total, width, scrollX }: TourPageProps) {
  const theme = useTheme();
  const Icon = STEP_ICONS[step.key];
  const range = [(index - 1) * width, index * width, (index + 1) * width];

  // The illustration grows and fades in as its page reaches the center (UI thread only).
  const artStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollX.get(), range, [SIDE_OPACITY, 1, SIDE_OPACITY], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(scrollX.get(), range, [SIDE_SCALE, 1, SIDE_SCALE], Extrapolation.CLAMP) }],
  }));

  return (
    <View style={[styles.page, { width }]}>
      <Animated.View style={[styles.halo, { backgroundColor: theme.accentSoft }, artStyle]}>
        <View style={[styles.art, { backgroundColor: theme.featured }]}>
          <Icon color={theme.onFeatured} size={ART_ICON_SIZE} strokeWidth={ART_ICON_STROKE} />
        </View>
      </Animated.View>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.stepLabel}>
        {strings.tour.stepOf(index + 1, total)}
      </ThemedText>
      <ThemedText type="heading" accessibilityRole="header" style={styles.title}>
        {step.title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.body}>
        {step.body}
      </ThemedText>
    </View>
  );
}

function Dot({ index, width, scrollX }: { index: number; width: number; scrollX: SharedValue<number> }) {
  const theme = useTheme();
  const range = [(index - 1) * width, index * width, (index + 1) * width];
  const style = useAnimatedStyle(() => {
    const focus = interpolate(scrollX.get(), range, [0, 1, 0], Extrapolation.CLAMP);
    return {
      width: DOT_SIZE + (ACTIVE_DOT_WIDTH - DOT_SIZE) * focus,
      opacity: 0.35 + 0.65 * focus,
    };
  });
  return <Animated.View style={[styles.dot, { backgroundColor: theme.accent }, style]} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  // The lock-up carries its own bottom margin; pull the pages a little closer to it.
  logo: { marginBottom: -Spacing.three },
  skip: { paddingHorizontal: Spacing.two, paddingVertical: Spacing.two },
  pressed: { opacity: 0.6 },
  pages: { flex: 1 },
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  halo: {
    width: HALO_SIZE,
    height: HALO_SIZE,
    borderRadius: HALO_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.three,
  },
  art: {
    width: ART_SIZE,
    height: ART_SIZE,
    borderRadius: Radius.large * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: { fontWeight: 700, fontVariant: ['tabular-nums'] },
  title: { fontSize: TITLE_FONT_SIZE, lineHeight: TITLE_LINE_HEIGHT, textAlign: 'center' },
  body: { textAlign: 'center', maxWidth: BODY_MAX_WIDTH },
  bottom: { alignItems: 'center', gap: Spacing.four, paddingHorizontal: Spacing.three },
  dots: { flexDirection: 'row', gap: Spacing.two, height: DOT_SIZE },
  dot: { height: DOT_SIZE, borderRadius: DOT_SIZE / 2 },
  nextButton: { alignSelf: 'stretch' },
});
