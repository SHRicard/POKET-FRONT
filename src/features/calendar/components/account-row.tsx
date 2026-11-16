import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { getInitials } from '@/shared/lib/initials';
import { strings } from '@/shared/strings';
import { MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

import type { CheckedAccount } from '../hooks/use-calendar-settings';

const AVATAR_SIZE = 36;

function subtitleOf(account: CheckedAccount): string {
  if (!account.isOnPhone) return strings.calendar.notOnPhone;
  return account.isProfile ? strings.calendar.profileAccount : strings.calendar.mainCalendar;
}

/** One checked account: initials, e-mail and which calendar is read (or why none is). */
export const AccountRow = memo(function AccountRow({ account }: { account: CheckedAccount }) {
  const theme = useTheme();
  const tone = account.isOnPhone ? (account.isProfile ? 'success' : 'accent') : 'warning';
  const soft = account.isOnPhone ? (account.isProfile ? theme.successSoft : theme.accentSoft) : theme.warningSoft;

  return (
    <View style={styles.row}>
      <View style={[styles.avatar, { backgroundColor: soft }]}>
        <ThemedText type="smallBold" themeColor={tone}>
          {getInitials(account.email)}
        </ThemedText>
      </View>
      <View style={styles.texts}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {account.email}
        </ThemedText>
        <ThemedText type="caption" themeColor={account.isOnPhone ? 'textSecondary' : 'warning'}>
          {subtitleOf(account)}
        </ThemedText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    minHeight: MinTouchSize + Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: Spacing.half },
});
