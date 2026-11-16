import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { strings } from '@/shared/strings';
import { MaxContentWidth, Radius, Spacing, useTheme } from '@/shared/theme';

import { ThemedText } from './themed-text';

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  /** Set to false when the content brings its own scrolling list. */
  scrollable?: boolean;
}

const MAX_HEIGHT_RATIO = '85%';
const HANDLE_WIDTH = 40;
const HANDLE_HEIGHT = 4;

/** Bottom sheet built on the platform modal; closes on backdrop press or the back button. */
export function Sheet({ visible, onClose, title, children, scrollable = true }: SheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const body = scrollable ? (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.body, styles.flexBody]}>{children}</View>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, { backgroundColor: theme.overlay }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={strings.common.close}
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { backgroundColor: theme.background, paddingBottom: insets.bottom + Spacing.three },
          ]}>
          <View style={[styles.handle, { backgroundColor: theme.border }]} />
          {title && (
            <ThemedText type="heading" style={styles.title} accessibilityRole="header">
              {title}
            </ThemedText>
          )}
          {body}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: MaxContentWidth,
    maxHeight: MAX_HEIGHT_RATIO,
    borderTopLeftRadius: Radius.large,
    borderTopRightRadius: Radius.large,
    paddingTop: Spacing.two,
  },
  handle: {
    alignSelf: 'center',
    width: HANDLE_WIDTH,
    height: HANDLE_HEIGHT,
    borderRadius: Radius.pill,
    marginBottom: Spacing.two,
  },
  title: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  body: { paddingHorizontal: Spacing.three, gap: Spacing.two, paddingBottom: Spacing.two },
  flexBody: { flexShrink: 1 },
});
