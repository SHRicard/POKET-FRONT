import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { strings } from '@/shared/strings';
import { Spacing, useTheme } from '@/shared/theme';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { ThemedText } from '@/shared/ui/themed-text';

import { FeatureChips } from '../components/feature-chips';
import { GetTheApp } from '../components/get-the-app';
import { PhonePreview } from '../components/phone-preview';
import { ReasonList } from '../components/reason-list';
import { LEAD_MAX_WIDTH, SIDE_COLUMN_MAX_WIDTH, WIDE_LAYOUT_MIN_WIDTH } from '../constants';
import { detectMobileOs } from '../model/mobile-os';

/** Read once: the visitor's device does not change while the page is open. */
const MOBILE_OS = detectMobileOs(navigator.userAgent, navigator.maxTouchPoints);

const HERO_TITLE_WIDE = { fontSize: 52, lineHeight: 58, letterSpacing: -1.5 } as const;
const HERO_TITLE_NARROW = { fontSize: 32, lineHeight: 38, letterSpacing: -0.5 } as const;
const FOOTER_LETTER_SPACING = 2;

/**
 * The only page of the web build. Running in the browser was evaluated and ruled out, so instead of
 * blocking the visitor the page explains that decision and why, what the app does and how to get
 * it. The brand leads: logo on top, the phone over the brand shield in the middle.
 *
 * Wide windows: reasons | phone | steps. Narrow ones (a phone browser): the steps come first,
 * since "Open the app" is what a visitor on a phone needs.
 */
export function MobileOnlyScreen() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_LAYOUT_MIN_WIDTH;

  const reasons = (
    <View key="reasons" style={isWide ? styles.sideColumn : styles.stackedColumn}>
      <ReasonList />
    </View>
  );
  const phone = <PhonePreview key="phone" />;
  const steps = (
    <View key="steps" style={isWide ? styles.sideColumn : styles.stackedColumn}>
      <GetTheApp mobileOs={MOBILE_OS} />
    </View>
  );

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.page}>
      <View style={styles.hero}>
        <BrandLogo />
        <Text
          accessibilityRole="header"
          style={[styles.title, isWide ? HERO_TITLE_WIDE : HERO_TITLE_NARROW, { color: theme.brandText }]}>
          {strings.mobileOnly.title}
        </Text>
        <ThemedText type="body" themeColor="textSecondary" style={styles.lead}>
          {strings.mobileOnly.lead}
        </ThemedText>
      </View>

      <View style={[styles.body, isWide && styles.bodyWide]}>
        {isWide ? [reasons, phone, steps] : [steps, reasons, phone]}
      </View>

      <FeatureChips />

      <View style={[styles.footer, { borderTopColor: theme.border }]}>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.footerText}>
          {strings.mobileOnly.footer}
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, alignItems: 'center', gap: Spacing.six, paddingTop: Spacing.six },
  hero: { alignItems: 'center', paddingHorizontal: Spacing.four },
  title: { fontWeight: 800, textAlign: 'center' },
  lead: {
    maxWidth: LEAD_MAX_WIDTH,
    marginTop: Spacing.three,
    fontSize: 19,
    lineHeight: 30,
    fontWeight: 500,
    textAlign: 'center',
  },
  body: { width: '100%', alignItems: 'center', gap: Spacing.five, paddingHorizontal: Spacing.four },
  bodyWide: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.five },
  sideColumn: { width: SIDE_COLUMN_MAX_WIDTH },
  stackedColumn: { width: '100%', maxWidth: LEAD_MAX_WIDTH },
  footer: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: Spacing.four,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerText: { fontWeight: 700, letterSpacing: FOOTER_LETTER_SPACING, textTransform: 'uppercase' },
});
