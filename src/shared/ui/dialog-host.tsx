import { CircleHelp, Info, TriangleAlert, type LucideIcon } from '@/shared/icons';
import { useSyncExternalStore } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { getCurrentDialog, resolveDialog, subscribeDialogs, type DialogTone } from '@/shared/lib/confirm';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme, type Theme } from '@/shared/theme';

import { Button } from './button';
import { ThemedText } from './themed-text';

const DIALOG_MAX_WIDTH = 360;
const ICON_CIRCLE_SIZE = 56;
const ENTER_DURATION_MS = 180;
const ACTION_HEIGHT = 48;

function toneStyle(tone: DialogTone, theme: Theme): { icon: LucideIcon; color: string; background: string } {
  switch (tone) {
    case 'destructive':
      return { icon: TriangleAlert, color: theme.danger, background: theme.dangerSoft };
    case 'info':
      return { icon: Info, color: theme.accent, background: theme.accentSoft };
    case 'default':
      return { icon: CircleHelp, color: theme.accent, background: theme.accentSoft };
  }
}

/**
 * Renders the dialogs requested with `confirm()` / `notify()` (`shared/lib/confirm`). Mount once,
 * at the root of the app. Tapping outside or pressing back counts as "cancel".
 */
export function DialogHost() {
  const theme = useTheme();
  const dialog = useSyncExternalStore(subscribeDialogs, getCurrentDialog, getCurrentDialog);

  if (!dialog) return null;

  const { icon: Icon, color, background } = toneStyle(dialog.tone, theme);
  const cancel = () => resolveDialog(dialog.id, false);
  const accept = () => resolveDialog(dialog.id, true);
  const confirmLabel = dialog.confirmLabel ?? (dialog.hasCancel ? strings.common.confirm : strings.common.gotIt);

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={cancel}>
      <Animated.View
        entering={FadeIn.duration(ENTER_DURATION_MS)}
        style={[styles.backdrop, { backgroundColor: theme.overlay }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={strings.common.close}
          onPress={cancel}
        />
        <Animated.View
          key={dialog.id}
          entering={ZoomIn.duration(ENTER_DURATION_MS)}
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={[styles.card, { backgroundColor: theme.background }]}>
          <View style={[styles.iconCircle, { backgroundColor: background }]}>
            <Icon color={color} size={IconSize.large} />
          </View>
          <View style={styles.texts}>
            <ThemedText type="heading" style={styles.centered} accessibilityRole="header">
              {dialog.title}
            </ThemedText>
            {dialog.message ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                {dialog.message}
              </ThemedText>
            ) : null}
          </View>
          <View style={styles.actions}>
            <Button
              label={confirmLabel}
              variant={dialog.tone === 'destructive' ? 'destructive' : 'primary'}
              onPress={accept}
              style={styles.action}
            />
            {dialog.hasCancel && (
              <Button label={strings.common.cancel} variant="secondary" onPress={cancel} style={styles.action} />
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  card: {
    width: '100%',
    maxWidth: DIALOG_MAX_WIDTH,
    borderRadius: Radius.large,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.three,
  },
  iconCircle: {
    width: ICON_CIRCLE_SIZE,
    height: ICON_CIRCLE_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { gap: Spacing.two, alignSelf: 'stretch' },
  centered: { textAlign: 'center' },
  // Stacked so long labels ("Mover a la papelera") are never truncated.
  actions: { gap: Spacing.two, alignSelf: 'stretch', marginTop: Spacing.one },
  action: { minHeight: ACTION_HEIGHT },
});
