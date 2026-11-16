import { StyleSheet, Text, type TextStyle } from 'react-native';

import { useTheme } from '@/shared/theme';

interface SectionLabelProps {
  children: string;
  align?: TextStyle['textAlign'];
}

const LETTER_SPACING = 3;

/** Small uppercase label in the brand color that opens a section ("CÓMO EMPEZAR"). */
export function SectionLabel({ children, align = 'left' }: SectionLabelProps) {
  const theme = useTheme();

  return (
    <Text accessibilityRole="header" style={[styles.label, { color: theme.brand, textAlign: align }]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: 800,
    letterSpacing: LETTER_SPACING,
    textTransform: 'uppercase',
  },
});
