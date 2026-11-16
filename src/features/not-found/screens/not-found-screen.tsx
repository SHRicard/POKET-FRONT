import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ArrowLeft } from '@/shared/icons';
import { strings } from '@/shared/strings';
import { MinTouchSize, Spacing } from '@/shared/theme';
import { IconButton, Screen, ThemedText } from '@/shared/ui';

import { BrandWordmark } from '../components/brand-wordmark';
import { ErrorCodeHero } from '../components/error-code-hero';
import { ShortcutGrid } from '../components/shortcut-grid';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Shown for a link to a screen that does not exist (`app/+not-found.tsx`): the brand, the error
 * code over the brand shield, and shortcuts to the main tabs.
 */
export function NotFoundScreen() {
  return (
    <Screen padded>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <IconButton icon={ArrowLeft} accessibilityLabel={strings.common.back} onPress={goBack} />
          <BrandWordmark />
          {/* Same width as the back button, so the wordmark stays centered. */}
          <View style={styles.headerSpacer} />
        </View>

        <ErrorCodeHero />

        <View style={styles.text}>
          <ThemedText type="subtitle" style={styles.title}>
            {strings.notFound.title}
          </ThemedText>
          <ThemedText type="body" themeColor="textSecondary" style={styles.message}>
            {strings.notFound.message}
          </ThemedText>
        </View>

        <ShortcutGrid />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: Spacing.four, paddingHorizontal: Spacing.two, paddingBottom: Spacing.five },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerSpacer: { width: MinTouchSize },
  text: { alignItems: 'center', gap: Spacing.two },
  title: { fontWeight: 800, textAlign: 'center' },
  message: { textAlign: 'center' },
});
