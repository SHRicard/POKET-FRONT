import { StyleSheet, View } from 'react-native';

import { CalendarDays } from '@/shared/icons';
import { formatTime } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';
import type { RecordingCalendarEvent } from '@/shared/types/api';

/** Attendees listed by name before collapsing the rest into "and N more". */
const VISIBLE_ATTENDEES = 3;

function attendeesLine(attendees: readonly string[]): string | null {
  if (attendees.length === 0) return null;
  const visible = attendees.slice(0, VISIBLE_ATTENDEES).join(', ');
  const hidden = attendees.length - VISIBLE_ATTENDEES;
  return strings.detail.meetingWith(hidden > 0 ? `${visible} ${strings.detail.meetingMore(hidden)}` : visible);
}

/** The calendar meeting a recording was made in: title, time and attendees. */
export function MeetingInfo({ event }: { event: RecordingCalendarEvent }) {
  const theme = useTheme();
  const time = `${formatTime(event.starts_at)} – ${formatTime(event.ends_at)}`;
  const details = [time, event.location, attendeesLine(event.attendees)].filter(Boolean).join(' · ');

  return (
    <View
      accessible
      accessibilityLabel={`${strings.detail.meetingLabel(event.title)}. ${details}`}
      style={[styles.container, { backgroundColor: theme.successSoft }]}>
      <CalendarDays color={theme.success} size={IconSize.small} />
      <View style={styles.texts}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {event.title}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
          {details}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  texts: { flex: 1 },
});
