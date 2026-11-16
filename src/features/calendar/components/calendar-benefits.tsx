import { StyleSheet, View } from 'react-native';

import { Sparkles, Tag, Users, type LucideIcon } from '@/shared/icons';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme, type ThemeColor } from '@/shared/theme';
import { Card, ThemedText } from '@/shared/ui';

const TILE_SIZE = 36;

interface Benefit {
  icon: LucideIcon;
  color: ThemeColor;
  soft: ThemeColor;
  title: string;
  hint: string;
}

const getBenefits = (): readonly Benefit[] => [
  {
    icon: Tag,
    color: 'accent',
    soft: 'accentSoft',
    title: strings.calendar.benefitTitle,
    hint: strings.calendar.benefitTitleHint,
  },
  {
    icon: Users,
    color: 'success',
    soft: 'successSoft',
    title: strings.calendar.benefitPeople,
    hint: strings.calendar.benefitPeopleHint,
  },
  {
    icon: Sparkles,
    color: 'warning',
    soft: 'warningSoft',
    title: strings.calendar.benefitSummary,
    hint: strings.calendar.benefitSummaryHint,
  },
];

/** What the user gets by turning the calendar link on. */
export function CalendarBenefits() {
  const theme = useTheme();
  return (
    <Card style={styles.card}>
      {getBenefits().map(({ icon: Icon, color, soft, title, hint }) => (
        <View key={title} style={styles.row}>
          <View style={[styles.tile, { backgroundColor: theme[soft] }]}>
            <Icon color={theme[color]} size={IconSize.medium} />
          </View>
          <View style={styles.texts}>
            <ThemedText type="smallBold">{title}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {hint}
            </ThemedText>
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1 },
});
