import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/shared/theme';

import { ThemedText } from './themed-text';

interface ScreenHeaderProps {
  title: string;
  /** Small line above the title (e.g. a greeting). */
  eyebrow?: string;
  /** Compact controls aligned to the right of the title (icon buttons, avatar...). */
  actions?: ReactNode;
  /** Content under the title row (search, filters...). */
  children?: ReactNode;
}

/** Large title header used at the top of the tab screens, separated from the content by a divider. */
export function ScreenHeader({ title, eyebrow, actions, children }: ScreenHeaderProps) {
  const theme = useTheme();
  return (
    <View style={[styles.container, { borderBottomColor: theme.border }]}>
      <View style={styles.titleRow}>
        <View style={styles.titles}>
          {eyebrow && (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {eyebrow}
            </ThemedText>
          )}
          <ThemedText type="subtitle" accessibilityRole="header" numberOfLines={1}>
            {title}
          </ThemedText>
        </View>
        {actions && <View style={styles.actions}>{actions}</View>}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    gap: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  titles: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
