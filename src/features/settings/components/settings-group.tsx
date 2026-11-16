import { Children, Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

import { ICON_TILE_SIZE } from './settings-row';

/** Left inset of the dividers, aligned with the row text (after the icon tile). */
const DIVIDER_INSET = Spacing.three + ICON_TILE_SIZE + Spacing.three;

interface SettingsGroupProps {
  title?: string;
  /** Small text under the card. */
  footer?: string;
  children: ReactNode;
}

/** Rounded card grouping related settings rows, with hairline dividers between them. */
export function SettingsGroup({ title, footer, children }: SettingsGroupProps) {
  const theme = useTheme();
  const rows = Children.toArray(children).filter(Boolean);

  return (
    <View style={styles.group}>
      {title && (
        <ThemedText type="caption" themeColor="textSecondary" accessibilityRole="header" style={styles.title}>
          {title.toUpperCase()}
        </ThemedText>
      )}
      <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 && <View style={[styles.divider, { backgroundColor: theme.border }]} />}
            {row}
          </Fragment>
        ))}
      </View>
      {footer && (
        <ThemedText type="caption" themeColor="textSecondary" style={styles.footer}>
          {footer}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  title: { paddingHorizontal: Spacing.three, letterSpacing: 0.5 },
  card: { borderRadius: Radius.large, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: DIVIDER_INSET },
  footer: { paddingHorizontal: Spacing.three },
});
