import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import {
  CloudUpload,
  FileText,
  Globe,
  LayoutTemplate,
  LifeBuoy,
  LogOut,
  ShieldCheck,
  SunMoon,
  Trash2,
  // PHONE-MIC (hidden): Mic,
  RadioReceiver,
  Blocks,
  Bot,
  CalendarDays,
  HardDrive,
  Signpost,
} from '@/shared/icons';
import { useState, useSyncExternalStore } from 'react';
import { StyleSheet } from 'react-native';

import { useSignOut } from '@/features/auth';
import { startGuide } from '@/features/guide';
import { getTemplateName, TemplatePickerSheet, useGetTemplatesQuery } from '@/features/templates';
import { getErrorMessage } from '@/shared/api';
import { confirm, notify } from '@/shared/lib/confirm';
import { reportError } from '@/shared/lib/report-error';
import { selectCurrentUser, useAppDispatch, useAppSelector } from '@/shared/store';
import { APP_LANGUAGES, strings } from '@/shared/strings';
import {
  getThemePreference,
  setThemePreference,
  Spacing,
  subscribeThemePreference,
  THEME_PREFERENCES,
  type ThemePreference,
} from '@/shared/theme';
import {
  ErrorState,
  LoadingState,
  OptionSheet,
  Screen,
  ScreenHeader,
  SpotlightIds,
  SpotlightScrollView,
  ThemedText,
  type SheetOption,
} from '@/shared/ui';
import type { SettingsPatch, UserLanguage } from '@/shared/types/api';

import { useGetSettingsQuery, useSetLanguageMutation, useUpdateSettingsMutation } from '../api/settings-api';
import { ProfileCard } from '../components/profile-card';
import { SettingsGroup } from '../components/settings-group';
import { SettingsRow, SettingsSwitchRow } from '../components/settings-row';
import { applyLanguageToApp, isUserLanguage } from '../model/user-language';

const appVersion = Constants.expoConfig?.version;

type Picker = 'language' | 'theme' | 'default_template' | null;

const getLanguageOptions = (): readonly SheetOption<UserLanguage>[] =>
  APP_LANGUAGES.map((language) => ({ value: language, label: strings.nativeLanguageNames[language] }));

function themeLabel(preference: ThemePreference): string {
  return preference === 'system' ? strings.common.automatic : strings.settings.themeOptions[preference];
}

const getThemeOptions = (): readonly SheetOption<ThemePreference>[] =>
  THEME_PREFERENCES.map((value) => ({ value, label: strings.settings.themeOptions[value] }));

function changeTheme(preference: ThemePreference) {
  setThemePreference(preference).catch((error: unknown) => reportError('theme.save', error));
}

export function SettingsScreen() {
  const router = useRouter();
  const user = useAppSelector(selectCurrentUser);
  const signOut = useSignOut();
  const dispatch = useAppDispatch();
  const { data: settings, error, isLoading, refetch } = useGetSettingsQuery();
  const { data: templates = [] } = useGetTemplatesQuery();
  const [updateSettings] = useUpdateSettingsMutation();
  const [saveLanguage] = useSetLanguageMutation();
  const [picker, setPicker] = useState<Picker>(null);
  const themePreference = useSyncExternalStore(
    subscribeThemePreference,
    getThemePreference,
    getThemePreference,
  );

  const save = async (patch: SettingsPatch) => {
    const result = await updateSettings(patch);
    if (result.error) notify(strings.settings.saveFailed, getErrorMessage(result.error));
  };

  /** Turns the profile flag back to false: the tour shows again from the first tab. */
  const replayTour = () => {
    void save({ tour_completed: false });
    router.navigate('/');
  };

  /** Profile language: app UI + transcripts / summaries generated from now on. */
  const changeLanguage = async (language: UserLanguage) => {
    if (language === settings?.language) return;
    const result = await saveLanguage(language);
    if (result.error) {
      notify(strings.settings.saveFailed, getErrorMessage(result.error));
      return;
    }
    applyLanguageToApp(language);
    // Read after the switch, so the notice is shown in the new language.
    notify(strings.languagePicker.changedTitle, strings.languagePicker.changedMessage);
  };

  const logout = async () => {
    const accepted = await confirm({
      title: strings.auth.logout,
      message: strings.auth.logoutConfirm,
      confirmLabel: strings.auth.logout,
      destructive: true,
    });
    if (accepted) await signOut();
  };

  if (isLoading) return <LoadingState />;
  if (!settings) {
    return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  const defaultTemplate = templates.find((template) => template.id === settings.default_template_id);
  const defaultTemplateName = defaultTemplate
    ? getTemplateName(defaultTemplate)
    : settings.default_template_id;
  const language = isUserLanguage(settings.language) ? settings.language : undefined;
  const closePicker = () => setPicker(null);

  return (
    <Screen>
      <ScreenHeader title={strings.settings.title} />
      <SpotlightScrollView contentContainerStyle={styles.content}>
        {/* Top to bottom: the recorder, what is done with the recordings, the connections, the
            app itself, help, and the account last. */}
        <SettingsGroup title={strings.settings.deviceSection}>
          {/* PHONE-MIC (hidden):
          <SettingsRow
            icon={Mic}
            tone="danger"
            title={strings.settings.recordWithPhone}
            value={strings.settings.recordWithPhoneHint}
            onPress={() => router.navigate({ pathname: '/', params: { record: '1' } })}
          />
          */}
          <SettingsRow
            icon={RadioReceiver}
            title={strings.settings.device}
            value={strings.settings.deviceHint}
            onPress={() => router.push('/device')}
            spotlightId={SpotlightIds.settingsDevice}
          />
          <SettingsSwitchRow
            icon={CloudUpload}
            title={strings.settings.autoUpload}
            subtitle={strings.settings.autoUploadHint}
            value={settings.auto_upload}
            onValueChange={(auto_upload) => void save({ auto_upload })}
          />
          <SettingsSwitchRow
            icon={ShieldCheck}
            tone="success"
            title={strings.settings.privacyMode}
            subtitle={strings.settings.privacyModeHint}
            value={settings.privacy_mode}
            onValueChange={(privacy_mode) => void save({ privacy_mode })}
          />
          <SettingsSwitchRow
            icon={HardDrive}
            tone="warning"
            title={strings.settings.deleteAfterSync}
            subtitle={strings.settings.deleteAfterSyncHint}
            value={settings.delete_after_sync === true}
            onValueChange={(delete_after_sync) => void save({ delete_after_sync })}
          />
        </SettingsGroup>

        <SettingsGroup title={strings.settings.recordingsSection} footer={strings.settings.defaultTemplateHint}>
          <SettingsRow
            icon={LayoutTemplate}
            tone="success"
            title={strings.settings.defaultTemplate}
            value={defaultTemplateName}
            onPress={() => setPicker('default_template')}
          />
          <SettingsRow
            icon={FileText}
            tone="warning"
            title={strings.settings.templates}
            onPress={() => router.push('/templates')}
            spotlightId={SpotlightIds.settingsTemplates}
          />
          <SettingsRow
            icon={CalendarDays}
            tone="success"
            title={strings.settings.calendar}
            value={strings.settings.calendarHint}
            onPress={() => router.push('/calendar')}
            spotlightId={SpotlightIds.settingsCalendar}
          />
          <SettingsRow
            icon={Trash2}
            tone="neutral"
            title={strings.settings.trash}
            onPress={() => router.push('/trash')}
          />
        </SettingsGroup>

        <SettingsGroup title={strings.settings.connectionsSection}>
          <SettingsRow
            icon={Blocks}
            tone="success"
            title={strings.settings.integrations}
            value={strings.settings.integrationsHint}
            onPress={() => router.push('/integrations')}
            spotlightId={SpotlightIds.settingsIntegrations}
          />
          <SettingsRow
            icon={Bot}
            tone="accent"
            title={strings.settings.aiConnections}
            value={strings.settings.aiConnectionsHint}
            onPress={() => router.push('/ai-connections')}
            spotlightId={SpotlightIds.settingsAiConnections}
          />
        </SettingsGroup>

        <SettingsGroup title={strings.settings.appSection} footer={strings.settings.languageHint}>
          <SettingsRow
            icon={Globe}
            title={strings.settings.language}
            value={language ? strings.nativeLanguageNames[language] : settings.language}
            onPress={() => setPicker('language')}
          />
          <SettingsRow
            icon={SunMoon}
            tone="warning"
            title={strings.settings.theme}
            value={themeLabel(themePreference)}
            onPress={() => setPicker('theme')}
          />
        </SettingsGroup>

        <SettingsGroup title={strings.settings.helpSection}>
          <SettingsRow
            icon={LifeBuoy}
            title={strings.settings.replayTour}
            value={strings.settings.replayTourHint}
            onPress={replayTour}
            spotlightId={SpotlightIds.settingsHelp}
          />
          <SettingsRow
            icon={Signpost}
            tone="success"
            title={strings.settings.startGuide}
            value={strings.settings.startGuideHint}
            onPress={() => dispatch(startGuide())}
          />
        </SettingsGroup>

        <SettingsGroup title={strings.settings.accountSection}>
          <ProfileCard fullName={user?.fullName} email={user?.email} />
          <SettingsRow icon={LogOut} title={strings.auth.logout} destructive onPress={() => void logout()} />
        </SettingsGroup>

        {appVersion && (
          <ThemedText type="caption" themeColor="textSecondary" style={styles.version}>
            {`${strings.appName} · ${strings.settings.version(appVersion)}`}
          </ThemedText>
        )}
      </SpotlightScrollView>

      <OptionSheet
        visible={picker === 'language'}
        title={strings.settings.language}
        options={getLanguageOptions()}
        selected={language}
        onSelect={(next) => {
          closePicker();
          void changeLanguage(next);
        }}
        onClose={closePicker}
      />
      <OptionSheet
        visible={picker === 'theme'}
        title={strings.settings.theme}
        options={getThemeOptions()}
        selected={themePreference}
        onSelect={(preference) => {
          closePicker();
          changeTheme(preference);
        }}
        onClose={closePicker}
      />
      <TemplatePickerSheet
        visible={picker === 'default_template'}
        selectedId={settings.default_template_id}
        onSelect={(default_template_id) => void save({ default_template_id })}
        onClose={closePicker}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, paddingBottom: Spacing.five, gap: Spacing.four },
  version: { textAlign: 'center' },
});
