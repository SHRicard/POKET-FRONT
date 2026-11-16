import { Linking, StyleSheet, View } from 'react-native';

import { APP_STORE_URL, PLAY_STORE_URL } from '@/shared/config/env';
import { Download, Smartphone } from '@/shared/icons';
import { reportError } from '@/shared/lib/report-error';
import { strings } from '@/shared/strings';
import { Radius, Spacing, useTheme } from '@/shared/theme';
import { Button } from '@/shared/ui/button';
import { ThemedText } from '@/shared/ui/themed-text';

import { APP_DEEP_LINK } from '../constants';
import type { MobileOs } from '../model/mobile-os';
import { SectionLabel } from './section-label';

interface GetTheAppProps {
  /** System of the visitor's phone, or `null` on a computer. */
  mobileOs: MobileOs | null;
}

const STEP_NUMBER_SIZE = 30;

const getSteps = () => [
  { key: 'install', text: strings.mobileOnly.steps.install },
  { key: 'signIn', text: strings.mobileOnly.steps.signIn },
  { key: 'record', text: strings.mobileOnly.steps.record },
];

/** Store pages open in a new tab. */
function openStorePage(url: string) {
  Linking.openURL(url).catch((error: unknown) => reportError('mobileOnly.openStore', error));
}

/** The app scheme must replace the current page: a new tab would stay blank on the phone. */
function openInstalledApp() {
  window.location.assign(APP_DEEP_LINK);
}

/**
 * How to start: three steps and the buttons that fit the visitor's device ("Open the app" on a
 * phone, the store of that phone, or both stores on a computer). Store buttons appear only when
 * their URL is configured (`EXPO_PUBLIC_PLAY_STORE_URL` / `EXPO_PUBLIC_APP_STORE_URL`).
 */
export function GetTheApp({ mobileOs }: GetTheAppProps) {
  const theme = useTheme();
  const androidUrl = mobileOs === 'ios' ? null : PLAY_STORE_URL;
  const iosUrl = mobileOs === 'android' ? null : APP_STORE_URL;
  const hasStoreButton = androidUrl !== null || iosUrl !== null;
  const hasButton = mobileOs !== null || hasStoreButton;
  const storeVariant = mobileOs ? 'secondary' : 'primary';

  return (
    <View style={styles.container}>
      <SectionLabel>{strings.mobileOnly.getAppTitle}</SectionLabel>

      <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
        {getSteps().map(({ key, text }, index) => (
          <View key={key} style={styles.step}>
            <View style={[styles.stepNumber, { backgroundColor: theme.accent }]}>
              <ThemedText type="smallBold" themeColor="onAccent">
                {index + 1}
              </ThemedText>
            </View>
            <ThemedText type="small" style={styles.stepText}>
              {text}
            </ThemedText>
          </View>
        ))}

        {hasButton && (
          <View style={styles.actions}>
            {mobileOs && (
              <Button label={strings.mobileOnly.openApp} icon={Smartphone} onPress={openInstalledApp} />
            )}
            {androidUrl && (
              <Button
                label={strings.mobileOnly.downloadAndroid}
                icon={Download}
                variant={storeVariant}
                onPress={() => openStorePage(androidUrl)}
              />
            )}
            {iosUrl && (
              <Button
                label={strings.mobileOnly.downloadIos}
                icon={Download}
                variant={storeVariant}
                onPress={() => openStorePage(iosUrl)}
              />
            )}
          </View>
        )}
      </View>

      {mobileOs && (
        <ThemedText type="small" themeColor="textSecondary">
          {strings.mobileOnly.openAppHint}
        </ThemedText>
      )}
      {!hasStoreButton && (
        <ThemedText type="small" themeColor="textSecondary">
          {strings.mobileOnly.noStoreLinks}
        </ThemedText>
      )}
      {!mobileOs && (
        <ThemedText type="small" themeColor="textSecondary">
          {strings.mobileOnly.phoneOnlyNote}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three },
  card: { gap: Spacing.three, padding: Spacing.four - Spacing.half, borderRadius: Radius.large },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  stepNumber: {
    width: STEP_NUMBER_SIZE,
    height: STEP_NUMBER_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { flex: 1, fontSize: 15, lineHeight: 22, fontWeight: 700 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.one },
});
