import { StyleSheet, View } from 'react-native';

import { AudioLines, FileText, ListChecks, MessagesSquare, type LucideIcon } from '@/shared/icons';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui/themed-text';

import { SectionLabel } from './section-label';

interface Feature {
  key: string;
  icon: LucideIcon;
  label: string;
}

const ICON_BUBBLE_SIZE = 32;

/** What the app does, once installed. */
const getFeatures = (): Feature[] => [
  { key: 'capture', icon: AudioLines, label: strings.mobileOnly.highlights.capture },
  { key: 'transcript', icon: FileText, label: strings.mobileOnly.highlights.transcript },
  { key: 'summary', icon: ListChecks, label: strings.mobileOnly.highlights.summary },
  { key: 'ask', icon: MessagesSquare, label: strings.mobileOnly.highlights.ask },
];

/** "What you will be able to do": one pill per capability, centered and wrapping. */
export function FeatureChips() {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <SectionLabel align="center">{strings.mobileOnly.highlightsTitle}</SectionLabel>
      <View style={styles.chips}>
        {getFeatures().map(({ key, icon: Icon, label }) => (
          <View key={key} style={[styles.chip, { backgroundColor: theme.backgroundElement }]}>
            <View style={[styles.iconBubble, { backgroundColor: theme.accentSoft }]}>
              <Icon size={IconSize.small} color={theme.accent} />
            </View>
            <ThemedText type="smallBold">{label}</ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.two },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingLeft: Spacing.two,
    paddingRight: Spacing.three,
    borderRadius: Radius.pill,
  },
  iconBubble: {
    width: ICON_BUBBLE_SIZE,
    height: ICON_BUBBLE_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
