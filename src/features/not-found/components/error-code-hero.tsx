import { StyleSheet, Text, View } from 'react-native';

import { strings } from '@/shared/strings';
import { useTheme } from '@/shared/theme';
import { BrandMark } from '@/shared/ui';

import { NOT_FOUND_CODE } from '../constants';

const HERO_HEIGHT = 270;
/** The brand shield behind the code, as a soft watermark. */
const WATERMARK_SIZE = 270;
const CODE_FONT_SIZE = 116;
const CODE_LETTER_SPACING = -4;
const LABEL_LETTER_SPACING = 3;

/** "Error code 404" in the brand color, over the brand shield. */
export function ErrorCodeHero() {
  const theme = useTheme();

  return (
    <View
      style={styles.hero}
      accessible
      accessibilityRole="header"
      accessibilityLabel={strings.notFound.codeAccessibility}>
      <View style={styles.watermark}>
        <BrandMark size={WATERMARK_SIZE} color={theme.accentSoft} />
      </View>
      <Text style={[styles.label, { color: theme.brand }]}>{strings.notFound.codeLabel}</Text>
      <Text style={[styles.code, { color: theme.brand }]}>{NOT_FOUND_CODE}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: HERO_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  watermark: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: 800,
    letterSpacing: LABEL_LETTER_SPACING,
    textTransform: 'uppercase',
  },
  code: {
    fontSize: CODE_FONT_SIZE,
    lineHeight: CODE_FONT_SIZE,
    fontWeight: 800,
    letterSpacing: CODE_LETTER_SPACING,
  },
});
