import { StyleSheet } from 'react-native';

import { Spacing } from '@/shared/theme';

import { ThemedText } from './themed-text';

interface SectionHeaderProps {
  title: string;
}

export function SectionHeader({ title }: SectionHeaderProps) {
  return (
    <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header" style={styles.header}>
      {title}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
    textTransform: 'uppercase',
  },
});
