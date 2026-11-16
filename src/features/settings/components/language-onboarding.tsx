import { Check } from '@/shared/icons';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { APP_LANGUAGES, getLanguage, strings } from '@/shared/strings';
import { IconSize, MaxContentWidth, Radius, Spacing, useTheme } from '@/shared/theme';
import { BrandLogo, Button, ThemedText } from '@/shared/ui';
import type { UserLanguage } from '@/shared/types/api';

import { useGetSettingsQuery, useSetLanguageMutation } from '../api/settings-api';
import { applyLanguageToApp, isUserLanguage } from '../model/user-language';

const OPTION_MIN_HEIGHT = 64;
const RADIO_SIZE = 24;
const ACTION_HEIGHT = 52;

interface LanguageOptionProps {
  language: UserLanguage;
  selected: boolean;
  onPress: () => void;
}

function LanguageOption({ language, selected, onPress }: LanguageOptionProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={strings.nativeLanguageNames[language]}
      onPress={onPress}
      style={[
        styles.option,
        {
          borderColor: selected ? theme.accent : theme.border,
          backgroundColor: selected ? theme.accentSoft : theme.backgroundElement,
        },
      ]}>
      <ThemedText type="heading" style={styles.optionLabel}>
        {strings.nativeLanguageNames[language]}
      </ThemedText>
      <View
        style={[
          styles.radio,
          {
            borderColor: selected ? theme.accent : theme.border,
            backgroundColor: selected ? theme.accent : 'transparent',
          },
        ]}>
        {selected && <Check color={theme.onAccent} size={IconSize.small} />}
      </View>
    </Pressable>
  );
}

/**
 * Keeps the app language in sync with the user profile and, until the user has picked one, shows a
 * mandatory full-screen language picker. The choice is stored on the profile (`PUT
 * /settings/language`), so transcripts, summaries and tasks are generated in it too.
 */
export function LanguageOnboarding() {
  const theme = useTheme();
  const { data: settings } = useGetSettingsQuery();
  const [saveLanguage, { isLoading, isError }] = useSetLanguageMutation();
  const [selected, setSelected] = useState<UserLanguage>(getLanguage());

  const profileLanguage = settings?.language_confirmed ? settings.language : undefined;

  // The profile is the source of truth: follow it when it was set on another device or session.
  useEffect(() => {
    if (isUserLanguage(profileLanguage)) applyLanguageToApp(profileLanguage);
  }, [profileLanguage]);

  const confirm = async () => {
    const result = await saveLanguage(selected);
    if (!result.error) applyLanguageToApp(selected);
  };

  return (
    <Modal
      // Strict `false`: a backend without the field (older version) must not trap the user.
      visible={settings?.language_confirmed === false}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      // Mandatory: the back button does not dismiss it.
      onRequestClose={() => undefined}>
      <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.column}>
            <BrandLogo />
            <View style={styles.texts}>
              <ThemedText type="subtitle" accessibilityRole="header" style={styles.centered}>
                {strings.languagePicker.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                {strings.languagePicker.message}
              </ThemedText>
            </View>
            <View accessibilityRole="radiogroup" style={styles.options}>
              {APP_LANGUAGES.map((language) => (
                <LanguageOption
                  key={language}
                  language={language}
                  selected={selected === language}
                  onPress={() => setSelected(language)}
                />
              ))}
            </View>
            {isError && (
              <ThemedText
                type="small"
                themeColor="danger"
                accessibilityLiveRegion="polite"
                style={styles.centered}>
                {strings.languagePicker.saveFailed}
              </ThemedText>
            )}
            <Button
              label={strings.languagePicker.continue}
              onPress={() => void confirm()}
              loading={isLoading}
              style={styles.action}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.four },
  column: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  texts: { gap: Spacing.two },
  centered: { textAlign: 'center' },
  options: { gap: Spacing.three },
  option: {
    minHeight: OPTION_MIN_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.large,
    borderWidth: 1.5,
  },
  optionLabel: { flex: 1 },
  radio: {
    width: RADIO_SIZE,
    height: RADIO_SIZE,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: { minHeight: ACTION_HEIGHT },
});
