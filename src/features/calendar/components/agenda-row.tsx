import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatTime } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

import type { AgendaMeeting } from '../model/agenda';

const TIME_COLUMN_WIDTH = 48;
const BAR_WIDTH = 4;
/** Names shown for the meeting happening now, before "and N more". */
const NAMED_ATTENDEES = 2;
const UPCOMING_BAR_OPACITY = 0.45;

function subtitleOf(meeting: AgendaMeeting): string {
  const { attendees } = meeting;
  if (meeting.status === 'now' && attendees.length > 0) {
    return strings.calendar.attendeesNamed(
      attendees.slice(0, NAMED_ATTENDEES).join(', '),
      Math.max(0, attendees.length - NAMED_ATTENDEES),
    );
  }
  const parts = [
    attendees.length > 0 ? strings.calendar.attendeesCount(attendees.length) : null,
    meeting.location,
    meeting.status === 'past' ? strings.calendar.meetingEnded : null,
  ];
  return parts.filter(Boolean).join(' · ');
}

/** One meeting of today's agenda: time, colored bar, title, attendees and the "now" badge. */
export const AgendaRow = memo(function AgendaRow({ meeting }: { meeting: AgendaMeeting }) {
  const theme = useTheme();
  const isNow = meeting.status === 'now';
  const isPast = meeting.status === 'past';
  const subtitle = subtitleOf(meeting);
  const barStyle = isNow
    ? { backgroundColor: theme.accent }
    : isPast
      ? { backgroundColor: theme.border }
      : { backgroundColor: theme.accent, opacity: UPCOMING_BAR_OPACITY };

  return (
    <View style={[styles.row, isNow && { backgroundColor: theme.accentSoft }]}>
      <ThemedText
        type={isNow ? 'smallBold' : 'small'}
        themeColor={isNow ? 'accent' : 'textSecondary'}
        style={styles.time}>
        {formatTime(meeting.start.toISOString())}
      </ThemedText>
      <View style={[styles.bar, barStyle]} />
      <View style={styles.texts}>
        <ThemedText type="smallBold" themeColor={isPast ? 'textSecondary' : 'text'} numberOfLines={1}>
          {meeting.title}
        </ThemedText>
        {subtitle.length > 0 && (
          <ThemedText type="caption" themeColor={isNow ? 'accent' : 'textSecondary'} numberOfLines={1}>
            {subtitle}
          </ThemedText>
        )}
      </View>
      {isNow && (
        <View style={[styles.badge, { backgroundColor: theme.accent }]}>
          <ThemedText type="caption" style={[styles.badgeText, { color: theme.onAccent }]}>
            {strings.calendar.meetingNow}
          </ThemedText>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
  },
  time: { width: TIME_COLUMN_WIDTH },
  bar: { width: BAR_WIDTH, alignSelf: 'stretch', borderRadius: Radius.small },
  texts: { flex: 1, gap: Spacing.half },
  badge: { borderRadius: Radius.pill, paddingHorizontal: Spacing.two, paddingVertical: Spacing.half },
  badgeText: { fontWeight: '700' },
});
