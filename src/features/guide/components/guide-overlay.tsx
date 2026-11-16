import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect as SvgRect } from 'react-native-svg';

import { Volume2, VolumeX } from '@/shared/icons';
import { useAppDispatch, useAppSelector } from '@/shared/store';
import { strings } from '@/shared/strings';
import { Radius, Spacing, useTheme } from '@/shared/theme';
import { Button, IconButton, ThemedText, type SpotlightRect } from '@/shared/ui';

import { holeAround, maskPath, placeBubble, type Size } from '../model/bubble-layout';
import { useGuideVoice } from '../hooks/use-guide-voice';
import { selectIsGuideVoiceOn, toggleGuideVoice } from '../model/guide-slice';
import { getGuideSteps, guideStepSpeech } from '../model/guide-steps';
import { locateSpotlightTarget } from '../services/locate-target';

const HOLE_PADDING = 10;
/** Tabs: a snug hole around icon and label, taller on top for the active tab's raised bubble. */
const TAB_HOLE_PADDING = 4;
const TAB_HOLE_EXTRA_TOP = 14;
const TAB_TARGET_PREFIX = 'tab:';
const HOLE_RADIUS = Radius.medium;
const RING_WIDTH = 2;
const ARROW_SIZE = 14;
const BUBBLE_METRICS = {
  gap: Spacing.three,
  margin: Spacing.three,
  arrowSize: ARROW_SIZE,
  cornerInset: Radius.large,
} as const;

/** Where the overlay sits in window coordinates (targets are measured in the same space). */
interface Frame extends Size {
  x: number;
  y: number;
}

interface Located {
  index: number;
  rect: SpotlightRect;
}

interface GuideOverlayProps {
  onClose: () => void;
}

/**
 * The step-by-step guide: opens each tab, dims the screen around one element and explains it in
 * a speech bubble. Steps whose element is not on screen are skipped.
 */
export function GuideOverlay({ onClose }: GuideOverlayProps) {
  const theme = useTheme();
  const steps = getGuideSteps();
  const [index, setIndex] = useState(0);
  const [located, setLocated] = useState<Located | null>(null);
  const [frame, setFrame] = useState<Frame>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });
  const rootRef = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    const allSteps = getGuideSteps();
    const step = allSteps[index];
    if (!step) return undefined;
    let isCancelled = false;
    const afterTabChange = index === 0 || allSteps[index - 1]?.route !== step.route;
    router.navigate(step.route);
    void locateSpotlightTarget(step.target, { afterTabChange }).then((rect) => {
      if (isCancelled) return;
      if (rect) setLocated({ index, rect });
      else if (index < getGuideSteps().length - 1) setIndex(index + 1);
      else onClose();
    });
    return () => {
      isCancelled = true;
    };
  }, [index, onClose]);

  const step = steps[index];
  const rect = located?.index === index ? located.rect : null;
  const screen: Size = { width: frame.width, height: frame.height };
  // Targets and overlay are both measured in window coordinates: make the target relative to the overlay.
  const local = rect ? { ...rect, x: rect.x - frame.x, y: rect.y - frame.y } : null;
  const isTab = step?.target.startsWith(TAB_TARGET_PREFIX) ?? false;
  const hole =
    local && frame.width > 0
      ? isTab
        ? holeAround(local, screen, TAB_HOLE_PADDING, TAB_HOLE_EXTRA_TOP)
        : holeAround(local, screen, HOLE_PADDING)
      : null;
  const holeRadius = HOLE_RADIUS;
  const isLast = index === steps.length - 1;
  const dispatch = useAppDispatch();
  const isVoiceOn = useAppSelector(selectIsGuideVoiceOn);
  // Read aloud once the bubble is on screen.
  useGuideVoice(hole && step ? { key: step.key, text: guideStepSpeech(step) } : null, isVoiceOn);

  const next = () => {
    if (isLast) onClose();
    else setIndex(index + 1);
  };

  const onLayout = () => {
    rootRef.current?.measureInWindow((x, y, width, height) => setFrame({ x, y, width, height }));
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View
        ref={rootRef}
        collapsable={false}
        style={StyleSheet.absoluteFill}
        onLayout={onLayout}
        accessibilityViewIsModal
        accessibilityLabel={strings.guide.dialogLabel}>
        {frame.width > 0 && (
          <Svg width={screen.width} height={screen.height} style={StyleSheet.absoluteFill}>
            <Path d={maskPath(screen, hole, holeRadius)} fill={theme.overlay} fillRule="evenodd" />
            {hole && (
              <SvgRect
                x={hole.x}
                y={hole.y}
                width={hole.width}
                height={hole.height}
                rx={Math.min(holeRadius, hole.width / 2, hole.height / 2)}
                fill="none"
                stroke={theme.accent}
                strokeWidth={RING_WIDTH}
              />
            )}
          </Svg>
        )}

        {hole && step && (
          <GuideBubble
            placement={placeBubble(hole, screen, BUBBLE_METRICS)}
            stepLabel={strings.guide.stepOf(index + 1, steps.length)}
            title={step.title}
            body={step.body}
            nextLabel={isLast ? strings.guide.finish : strings.guide.next}
            isVoiceOn={isVoiceOn}
            onToggleVoice={() => dispatch(toggleGuideVoice())}
            onNext={next}
            onExit={onClose}
          />
        )}
      </View>
    </Modal>
  );
}

interface GuideBubbleProps {
  placement: ReturnType<typeof placeBubble>;
  stepLabel: string;
  title: string;
  body: string;
  nextLabel: string;
  isVoiceOn: boolean;
  onToggleVoice: () => void;
  onNext: () => void;
  onExit: () => void;
}

/** Speech bubble next to the highlighted element, its arrow pointing at it. */
function GuideBubble({
  placement,
  stepLabel,
  title,
  body,
  nextLabel,
  isVoiceOn,
  onToggleVoice,
  onNext,
  onExit,
}: GuideBubbleProps) {
  const theme = useTheme();
  const isBelow = placement.side === 'below';
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.bubble,
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        isBelow ? { top: placement.offset } : { bottom: placement.offset },
      ]}>
      <View
        style={[
          styles.arrow,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: theme.border,
            left: placement.arrowLeft,
          },
          isBelow ? styles.arrowTop : styles.arrowBottom,
        ]}
      />
      <View style={styles.header}>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.stepLabel}>
          {stepLabel}
        </ThemedText>
        <IconButton
          icon={isVoiceOn ? Volume2 : VolumeX}
          accessibilityLabel={isVoiceOn ? strings.guide.voiceOff : strings.guide.voiceOn}
          onPress={onToggleVoice}
        />
      </View>
      <ThemedText type="smallBold" accessibilityRole="header">
        {title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {body}
      </ThemedText>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.guide.exit}
          onPress={onExit}
          hitSlop={Spacing.two}
          style={({ pressed }) => [styles.exit, pressed && styles.pressed]}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {strings.guide.exit}
          </ThemedText>
        </Pressable>
        <Button label={nextLabel} onPress={onNext} compact />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    position: 'absolute',
    left: BUBBLE_METRICS.margin,
    right: BUBBLE_METRICS.margin,
    padding: Spacing.three,
    gap: Spacing.one,
    borderRadius: Radius.large,
    borderWidth: StyleSheet.hairlineWidth,
  },
  arrow: {
    position: 'absolute',
    width: ARROW_SIZE,
    height: ARROW_SIZE,
    borderWidth: StyleSheet.hairlineWidth,
    transform: [{ rotate: '45deg' }],
  },
  // Half of the rotated square sticks out of the bubble; its inner half is covered by the content.
  arrowTop: { top: -ARROW_SIZE / 2, borderRightWidth: 0, borderBottomWidth: 0 },
  arrowBottom: {
    bottom: -ARROW_SIZE / 2,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepLabel: { fontVariant: ['tabular-nums'] },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
  },
  exit: { paddingVertical: Spacing.one },
  pressed: { opacity: 0.6 },
});
