import { StatusBar } from 'expo-status-bar';
import { Image, StyleSheet } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';

import { strings } from '@/shared/strings';
import { BrandColors } from '@/shared/theme';

/** Full brand lock-up (`assets/brand/useteam-pocket-color-oscuro-sin-fondo.svg`), for dark backgrounds. */
const LOGO = require('../../../assets/images/launch-logo.png');
const LOGO_ASPECT_RATIO = 1000 / 676;
/**
 * Same size as the native splash (`imageWidth` of `expo-splash-screen` in app.json), so the hand-off
 * does not jump. Android 12+ masks the splash icon to a 192 dp circle: a 156 dp wide logo (aspect
 * 1.48) is the largest that fits inside it uncropped.
 */
const LOGO_WIDTH = 156;
const FADE_OUT_MS = 350;

/**
 * Shown over the app while it starts. It continues the native splash (same background, same logo,
 * same size), so the user sees one continuous launch screen; it appears instantly (no fade-in).
 */
export function LaunchScreen() {
  return (
    <Animated.View
      exiting={FadeOut.duration(FADE_OUT_MS)}
      style={[StyleSheet.absoluteFill, styles.container]}
      accessible
      accessibilityLabel={`${strings.appName}. ${strings.brand.tagline}`}>
      <StatusBar style="light" />
      <Image source={LOGO} resizeMode="contain" style={styles.logo} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: BrandColors.night, alignItems: 'center', justifyContent: 'center' },
  logo: { width: LOGO_WIDTH, height: LOGO_WIDTH / LOGO_ASPECT_RATIO },
});
