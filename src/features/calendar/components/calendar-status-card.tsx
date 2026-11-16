import { StyleSheet, Switch, View } from 'react-native';

import { CalendarCheck, CalendarDays } from '@/shared/icons';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

const ICON_TILE_SIZE = 44;
/** White veil behind the icon, over the featured blue. */
const VEIL_OPACITY = 0.16;
const SECONDARY_TEXT_OPACITY = 0.82;

interface CalendarStatusCardProps {
  isEnabled: boolean;
  /** Today's meetings, when known. */
  meetingsToday: number | null;
  accountsCount: number;
  onToggle: (enabled: boolean) => void;
}

/** Featured card on top of the calendar screen: status, today's count and the on / off switch. */
export function CalendarStatusCard({ isEnabled, meetingsToday, accountsCount, onToggle }: CalendarStatusCardProps) {
  const theme = useTheme();
  const Icon = isEnabled ? CalendarCheck : CalendarDays;
  const secondary = { color: theme.onFeatured, opacity: SECONDARY_TEXT_OPACITY };
  const summary =
    isEnabled && meetingsToday !== null
      ? strings.calendar.statusSummary(meetingsToday, accountsCount)
      : strings.calendar.linkSwitch;

  return (
    <View style={[styles.card, { backgroundColor: theme.featured }]}>
      <View style={styles.top}>
        <View style={styles.iconTile}>
          <View style={[styles.veil, { backgroundColor: theme.onFeatured }]} />
          <Icon color={theme.onFeatured} size={IconSize.medium} />
        </View>
        <View style={styles.texts}>
          <ThemedText type="default" style={[styles.title, { color: theme.onFeatured }]}>
            {isEnabled ? strings.calendar.statusActive : strings.calendar.statusInactive}
          </ThemedText>
          <ThemedText type="small" style={secondary}>
            {summary}
          </ThemedText>
        </View>
        <Switch
          accessibilityLabel={strings.calendar.linkSwitch}
          value={isEnabled}
          onValueChange={onToggle}
          trackColor={{ true: theme.success, false: theme.border }}
          thumbColor={theme.onFeatured}
        />
      </View>
      <ThemedText type="small" style={secondary}>
        {isEnabled ? strings.calendar.statusActiveHint : strings.calendar.statusInactiveHint}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.large, padding: Spacing.three + Spacing.half, gap: Spacing.three },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  iconTile: {
    width: ICON_TILE_SIZE,
    height: ICON_TILE_SIZE,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  veil: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: VEIL_OPACITY },
  texts: { flex: 1, gap: Spacing.half },
  title: { fontWeight: '700' },
});
