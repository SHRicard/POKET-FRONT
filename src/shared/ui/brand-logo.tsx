import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/use-theme';

const MARK_SIZE = 80;
/** Viewport of the mark artwork (`assets/brand/useteam-pocket-color-*.svg`), cropped to the shield. */
const MARK_VIEWBOX = '75 135 467 500';
const MARK_STROKE_WIDTH = 24;
const MARK_MITER_LIMIT = 10;
const MARK_PATH = 'M271 579L362 514L225 415V250L112 165V460L305 605L505 460V170L395 245V420L319 484';
const GRADIENT_ID = 'brandMarkGradient';

interface BrandMarkProps {
  size?: number;
  /** Solid stroke color (e.g. a watermark). The brand gradient when omitted. */
  color?: string;
}

/** Shield-shaped "U" brand mark, drawn with the brand gradient unless a color is given. */
export function BrandMark({ size = MARK_SIZE, color }: BrandMarkProps) {
  const theme = useTheme();

  return (
    <Svg width={size} height={size} viewBox={MARK_VIEWBOX}>
      {color === undefined && (
        <Defs>
          <LinearGradient id={GRADIENT_ID} x1="100" y1="600" x2="520" y2="160" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={theme.brandGradientStart} />
            <Stop offset="1" stopColor={theme.brandGradientEnd} />
          </LinearGradient>
        </Defs>
      )}
      <Path
        d={MARK_PATH}
        fill="none"
        stroke={color ?? `url(#${GRADIENT_ID})`}
        strokeWidth={MARK_STROKE_WIDTH}
        strokeLinejoin="miter"
        strokeMiterlimit={MARK_MITER_LIMIT}
      />
    </Svg>
  );
}

/** Brand lock-up: mark, "useTeam Pocket" wordmark and tagline. */
export function BrandLogo() {
  const theme = useTheme();

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${strings.appName}. ${strings.brand.tagline}`}>
      <BrandMark />
      <Text style={[styles.wordmark, { color: theme.brandText }]}>
        {strings.brand.company} <Text style={{ color: theme.brand }}>{strings.brand.product}</Text>
      </Text>
      <Text style={[styles.tagline, { color: theme.brandTagline }]}>{strings.brand.tagline}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: Spacing.two, marginBottom: Spacing.five },
  wordmark: { fontSize: 32, lineHeight: 38, fontWeight: 800, letterSpacing: -1, marginTop: Spacing.two },
  tagline: { fontSize: 12, lineHeight: 16, fontWeight: 500, letterSpacing: 4, textTransform: 'uppercase' },
});
