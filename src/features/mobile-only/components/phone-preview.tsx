import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

import { strings } from '@/shared/strings';
import { BrandColors, Spacing, useColorScheme, useTheme } from '@/shared/theme';
import { BrandMark } from '@/shared/ui/brand-logo';

/** Summary screen of a recording (sample data from the user manual), one per color scheme. */
const SCREENSHOTS = {
  light: require('../../../../assets/web/app-preview-light.jpg'),
  dark: require('../../../../assets/web/app-preview-dark.jpg'),
};
/** The screenshots are 1080 × 2400 (a 20:9 phone). */
const SCREEN_ASPECT_RATIO = 1080 / 2400;
const SCREEN_WIDTH = 270;
/** Explicit height: on the web an image ignores `aspectRatio` and keeps its file height. */
const SCREEN_HEIGHT = Math.round(SCREEN_WIDTH / SCREEN_ASPECT_RATIO);
const BEZEL_WIDTH = 10;
const FRAME_RADIUS = 44;
const SCREEN_RADIUS = FRAME_RADIUS - BEZEL_WIDTH;
const SHADOW_OPACITY = 0.25;
const SHADOW_RADIUS = 32;
const SHADOW_OFFSET_Y = 16;

/** The brand shield behind the phone, as a soft watermark. */
const SHIELD_SIZE = 420;
/** The shield starts below the top of the phone, so the phone stands out of it. */
const SHIELD_TOP = 110;
const STAGE_HEIGHT = SCREEN_HEIGHT + 2 * BEZEL_WIDTH + 2 * Spacing.three;

/** The app's summary screen inside a phone frame, over the brand shield, matching the color scheme. */
export function PhonePreview() {
  const scheme = useColorScheme();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const shieldSize = Math.min(SHIELD_SIZE, width - 2 * Spacing.four);

  return (
    <View style={[styles.stage, { width: shieldSize }]}>
      <View style={styles.shield}>
        <BrandMark size={shieldSize} color={theme.accentSoft} />
      </View>
      <View style={[styles.frame, { shadowColor: theme.shadow }]}>
        <Image
          source={SCREENSHOTS[scheme]}
          style={styles.screen}
          resizeMode="cover"
          accessibilityLabel={strings.mobileOnly.previewLabel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { height: STAGE_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  shield: {
    position: 'absolute',
    top: SHIELD_TOP,
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  frame: {
    padding: BEZEL_WIDTH,
    borderRadius: FRAME_RADIUS,
    backgroundColor: BrandColors.night,
    shadowOpacity: SHADOW_OPACITY,
    shadowRadius: SHADOW_RADIUS,
    shadowOffset: { width: 0, height: SHADOW_OFFSET_Y },
  },
  screen: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    borderRadius: SCREEN_RADIUS,
  },
});
