import { CircleAlert, type LucideIcon } from '@/shared/icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { IconSize, Spacing, useTheme } from '@/shared/theme';

import { Button } from './button';
import { ThemedText } from './themed-text';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionLoading?: boolean;
}

/** Centered placeholder for empty lists and "nothing here yet" situations. */
export function EmptyState({
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
  actionLoading,
}: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View style={styles.container}>
      {Icon && <Icon color={theme.textSecondary} size={IconSize.hero} />}
      <ThemedText type="heading" style={styles.centered}>
        {title}
      </ThemedText>
      {message && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
          {message}
        </ThemedText>
      )}
      {actionLabel && onAction && (
        <Button label={actionLabel} onPress={onAction} loading={actionLoading} style={styles.action} />
      )}
    </View>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

/** Explicit error placeholder with an optional retry action. */
export function ErrorState({ title = strings.errors.loadFailed, message, onRetry }: ErrorStateProps) {
  return (
    <EmptyState
      icon={CircleAlert}
      title={title}
      message={message}
      actionLabel={onRetry ? strings.common.retry : undefined}
      onAction={onRetry}
    />
  );
}

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message }: LoadingStateProps) {
  const theme = useTheme();
  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityLabel={message ?? strings.common.loading}>
      <ActivityIndicator color={theme.accent} size="large" />
      {message && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
          {message}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    padding: Spacing.five,
  },
  centered: { textAlign: 'center' },
  action: { marginTop: Spacing.two },
});
