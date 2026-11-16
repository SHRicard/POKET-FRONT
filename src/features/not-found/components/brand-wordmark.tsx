import { StyleSheet, Text, View } from 'react-native';

import { strings } from '@/shared/strings';
import { useTheme } from '@/shared/theme';

/** Compact "useTeam Pocket · Smart Solutions" lock-up for a screen header. */
export function BrandWordmark() {
  const theme = useTheme();

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${strings.appName}. ${strings.brand.tagline}`}>
      <Text style={[styles.wordmark, { color: theme.brandText }]}>
        {strings.brand.company} <Text style={{ color: theme.brand }}>{strings.brand.product}</Text>
      </Text>
      <Text style={[styles.tagline, { color: theme.brandTagline }]}>{strings.brand.tagline}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 2 },
  wordmark: { fontSize: 20, lineHeight: 24, fontWeight: 800 },
  tagline: { fontSize: 9, lineHeight: 12, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase' },
});
