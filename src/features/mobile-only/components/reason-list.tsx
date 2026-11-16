import { StyleSheet, View } from 'react-native';

import { Bluetooth, CalendarDays, Lock, type LucideIcon } from '@/shared/icons';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui/themed-text';

import { SectionLabel } from './section-label';

interface Reason {
  key: string;
  icon: LucideIcon;
  text: string;
}

const ICON_BUBBLE_SIZE = 40;

/** Why the app is not offered in the browser: a decision, not a missing feature. */
const getReasons = (): Reason[] => [
  { key: 'recorder', icon: Bluetooth, text: strings.mobileOnly.reasons.recorder },
  { key: 'calendar', icon: CalendarDays, text: strings.mobileOnly.reasons.calendar },
  { key: 'secure', icon: Lock, text: strings.mobileOnly.reasons.secure },
];

/** "Why only on your phone": one card per reason. */
export function ReasonList() {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <SectionLabel>{strings.mobileOnly.whyTitle}</SectionLabel>
      {getReasons().map(({ key, icon: Icon, text }) => (
        <View key={key} style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
          <View style={[styles.iconBubble, { backgroundColor: theme.accentSoft }]}>
            <Icon size={IconSize.medium} color={theme.accent} />
          </View>
          <ThemedText type="small" style={styles.text}>
            {text}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.large,
  },
  iconBubble: {
    width: ICON_BUBBLE_SIZE,
    height: ICON_BUBBLE_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, fontSize: 15, lineHeight: 22, fontWeight: 700 },
});
