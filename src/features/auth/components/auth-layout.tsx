import { Link, type Href } from 'expo-router';
import type { LucideIcon } from '@/shared/icons';
import { CircleAlert } from '@/shared/icons';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { getErrorMessage, type ApiError } from '@/shared/api';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { BrandLogo, Button, Screen, ThemedText } from '@/shared/ui';

import { useGoogleSignIn } from '../hooks/use-auth-actions';
import { isGoogleSignInAvailable } from '../services/google-sign-in';
import { GoogleButton } from './google-button';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  submitLabel: string;
  submitIcon: LucideIcon;
  onSubmit: () => void;
  isLoading: boolean;
  error: ApiError | null;
  switchLabel: string;
  switchHref: Href;
  children: ReactNode;
}

const FORM_MAX_WIDTH = 440;
/** Taller primary action than the default button, so it reads as the main call to action. */
const SUBMIT_HEIGHT = 52;
const SCREEN_EDGES = ['top', 'bottom', 'left', 'right'] as const;

function OrDivider() {
  const theme = useTheme();
  return (
    <View style={styles.divider} importantForAccessibility="no-hide-descendants">
      <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
      <ThemedText type="caption" themeColor="textSecondary">
        {strings.auth.orDivider}
      </ThemedText>
      <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
    </View>
  );
}

function ServerError({ error }: { error: ApiError }) {
  const theme = useTheme();
  return (
    <View
      style={[styles.errorBox, { backgroundColor: theme.dangerSoft }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive">
      <CircleAlert color={theme.danger} size={IconSize.small} />
      <ThemedText type="caption" themeColor="danger" style={styles.errorText}>
        {getErrorMessage(error)}
      </ThemedText>
    </View>
  );
}

/** Shared frame of the login and register screens: brand, form, server error and switch link. */
export function AuthLayout({
  title,
  subtitle,
  submitLabel,
  submitIcon,
  onSubmit,
  isLoading,
  error,
  switchLabel,
  switchHref,
  children,
}: AuthLayoutProps) {
  const google = useGoogleSignIn();
  const isBusy = isLoading || google.isLoading;
  const shownError = error ?? google.error;

  const submit = () => {
    google.reset();
    onSubmit();
  };

  return (
    <Screen edges={SCREEN_EDGES}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.content}>
          <View style={styles.column}>
            <BrandLogo />
            <View style={styles.form}>
              <View style={styles.header}>
                <ThemedText type="heading" accessibilityRole="header">
                  {title}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {subtitle}
                </ThemedText>
              </View>
              <View style={styles.fields}>{children}</View>
              {shownError && <ServerError error={shownError} />}
              <Button
                label={submitLabel}
                icon={submitIcon}
                onPress={submit}
                loading={isLoading}
                disabled={google.isLoading}
                style={styles.submit}
              />
              {isGoogleSignInAvailable && (
                <>
                  <OrDivider />
                  <GoogleButton
                    onPress={() => void google.submit()}
                    loading={google.isLoading}
                    disabled={isLoading}
                  />
                </>
              )}
            </View>
            <Link href={switchHref} replace style={styles.link} disabled={isBusy}>
              <ThemedText type="small" themeColor="accent">
                {switchLabel}
              </ThemedText>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.four },
  column: { width: '100%', maxWidth: FORM_MAX_WIDTH, gap: Spacing.four },
  form: { gap: Spacing.four },
  header: { gap: Spacing.two },
  fields: { gap: Spacing.four },
  submit: { minHeight: SUBMIT_HEIGHT, marginTop: Spacing.two },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.small,
  },
  errorText: { flex: 1 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth },
  link: { alignSelf: 'center', padding: Spacing.two },
});
