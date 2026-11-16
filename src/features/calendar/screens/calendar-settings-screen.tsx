import { useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { CalendarDays, CircleAlert, RefreshCw, ShieldCheck } from '@/shared/icons';
import { notify } from '@/shared/lib/confirm';
import { formatWeekdayDate } from '@/shared/lib/format';
import { reportError } from '@/shared/lib/report-error';
import { selectCurrentUser, useAppSelector } from '@/shared/store';
import { strings } from '@/shared/strings';
import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { Button, Card, EmptyState, IconButton, LoadingState, Screen, ThemedText } from '@/shared/ui';

import { AccountRow } from '../components/account-row';
import { AgendaRow } from '../components/agenda-row';
import { CalendarBenefits } from '../components/calendar-benefits';
import { CalendarStatusCard } from '../components/calendar-status-card';
import { ManageAccountsSheet } from '../components/manage-accounts-sheet';
import { useCalendarSettings } from '../hooks/use-calendar-settings';
import { useDayAgenda } from '../hooks/use-day-agenda';
import { sameAccount } from '../model/preference';

/** Opened from Ajustes with a native header (title + back), so only the side and bottom edges. */
const SCREEN_EDGES = ['left', 'right', 'bottom'] as const;

const openPhoneSettings = () => {
  Linking.openSettings().catch((error: unknown) => reportError('calendar.open_settings', error));
};

/** Android's account sync screen: the app cannot force Google to sync, the user can there. */
const ANDROID_SYNC_SETTINGS = 'android.settings.SYNC_SETTINGS';
const canOpenSyncSettings = Platform.OS === 'android';

const openSyncSettings = () => {
  Linking.sendIntent(ANDROID_SYNC_SETTINGS).catch((error: unknown) => {
    reportError('calendar.open_sync_settings', error);
    openPhoneSettings();
  });
};

/**
 * Ajustes → Calendario: status card with the switch, today's agenda (what a recording made now
 * would link to) and the accounts whose meetings are checked, managed from a sheet.
 */
export function CalendarSettingsScreen() {
  const theme = useTheme();
  const profileEmail = useAppSelector(selectCurrentUser)?.email ?? null;
  const settings = useCalendarSettings();
  const { access, isEnabled, accounts } = settings;
  const agenda = useDayAgenda(settings.calendarIds, isEnabled);
  const [isManaging, setManaging] = useState(false);

  if (access === null) return <LoadingState />;
  if (access === 'unavailable') {
    return (
      <Screen edges={SCREEN_EDGES}>
        <EmptyState
          icon={CalendarDays}
          title={strings.calendar.unavailableTitle}
          message={strings.calendar.unavailableMessage}
        />
      </Screen>
    );
  }

  const toggle = (enabled: boolean) => {
    settings.setEnabled(enabled).catch((error: unknown) => {
      reportError('calendar.enable', error);
      notify(strings.errors.actionFailed);
    });
  };

  // Accounts offered in "Gestionar": the phone's ones plus any checked account it no longer has.
  const manageable = [
    ...settings.phoneAccounts,
    ...accounts.filter((a) => !settings.phoneAccounts.some((p) => sameAccount(p, a.email))).map((a) => a.email),
  ];
  const meetings = agenda.meetings;

  return (
    <Screen edges={SCREEN_EDGES}>
      <ScrollView contentContainerStyle={styles.content}>
        <CalendarStatusCard
          isEnabled={isEnabled}
          meetingsToday={meetings?.length ?? null}
          accountsCount={accounts.filter((account) => account.isOnPhone).length}
          onToggle={toggle}
        />

        {access === 'denied' && (
          <Card style={styles.card}>
            <View style={styles.inline}>
              <CircleAlert size={IconSize.small} color={theme.warning} />
              <ThemedText type="smallBold">{strings.calendar.deniedTitle}</ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {strings.calendar.deniedMessage}
            </ThemedText>
            <Button label={strings.calendar.openSettings} variant="secondary" compact onPress={openPhoneSettings} />
          </Card>
        )}

        {!isEnabled && <CalendarBenefits />}

        {isEnabled && (
          <View style={styles.section}>
            <View style={styles.sectionTitle}>
              <View>
                <ThemedText type="heading">{strings.calendar.today}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatWeekdayDate(new Date())}
                </ThemedText>
              </View>
              {agenda.isReloading ? (
                <ActivityIndicator color={theme.accent} style={styles.reloading} />
              ) : (
                <IconButton
                  icon={RefreshCw}
                  color="accent"
                  filled
                  accessibilityLabel={strings.calendar.refreshAgenda}
                  onPress={agenda.reload}
                />
              )}
            </View>
            <View style={[styles.list, { backgroundColor: theme.backgroundElement }]}>
              {meetings === null ? (
                <ActivityIndicator color={theme.accent} style={styles.placeholder} />
              ) : meetings.length === 0 ? (
                <ThemedText type="small" themeColor="textSecondary" style={styles.placeholder}>
                  {agenda.failed ? strings.calendar.agendaFailed : strings.calendar.noMeetingsToday}
                </ThemedText>
              ) : (
                meetings.map((meeting) => <AgendaRow key={meeting.id} meeting={meeting} />)
              )}
            </View>
            {canOpenSyncSettings && (
              <View style={styles.syncHint}>
                <ThemedText type="caption" themeColor="textSecondary" style={styles.privacyText}>
                  {strings.calendar.syncHint}
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={strings.calendar.syncAccounts}
                  onPress={openSyncSettings}
                  style={({ pressed }) => [
                    styles.manage,
                    { backgroundColor: pressed ? theme.backgroundSelected : theme.accentSoft },
                  ]}>
                  <ThemedText type="smallBold" themeColor="accent">
                    {strings.calendar.syncAccounts}
                  </ThemedText>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {isEnabled && (
          <View style={styles.section}>
            <View style={styles.sectionTitle}>
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.caps}>
                {strings.calendar.accountsSection}
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={strings.calendar.manageTitle}
                onPress={() => setManaging(true)}
                style={({ pressed }) => [
                  styles.manage,
                  { backgroundColor: pressed ? theme.backgroundSelected : theme.accentSoft },
                ]}>
                <ThemedText type="smallBold" themeColor="accent">
                  {strings.calendar.manage}
                </ThemedText>
              </Pressable>
            </View>
            <View style={[styles.list, { backgroundColor: theme.backgroundElement }]}>
              {accounts.length === 0 ? (
                <ThemedText type="small" themeColor="textSecondary" style={styles.placeholder}>
                  {strings.calendar.noAccounts}
                </ThemedText>
              ) : (
                accounts.map((account) => <AccountRow key={account.email} account={account} />)
              )}
            </View>
          </View>
        )}

        <View style={styles.privacy}>
          <ShieldCheck color={theme.success} size={IconSize.small} />
          <ThemedText type="caption" themeColor="textSecondary" style={styles.privacyText}>
            {strings.calendar.privacyNote}
          </ThemedText>
        </View>
      </ScrollView>

      <ManageAccountsSheet
        visible={isManaging}
        accounts={manageable}
        profileEmail={profileEmail}
        isChecked={settings.isChecked}
        onChange={settings.setChecked}
        onClose={() => setManaging(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.four },
  card: { gap: Spacing.two },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  section: { gap: Spacing.two },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
  },
  caps: { textTransform: 'uppercase' },
  list: { borderRadius: Radius.large, overflow: 'hidden', paddingVertical: Spacing.one },
  placeholder: { padding: Spacing.three, textAlign: 'center' },
  manage: {
    minHeight: MinTouchSize - Spacing.two,
    justifyContent: 'center',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
  },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.one },
  privacyText: { flex: 1 },
  reloading: { width: MinTouchSize, height: MinTouchSize },
  syncHint: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.one },
});
