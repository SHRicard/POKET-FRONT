import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing, useTheme } from '@/shared/theme';

const DEFAULT_EDGES: readonly Edge[] = ['top', 'left', 'right'];

interface ScreenProps {
  children: ReactNode;
  /** Safe-area edges to pad. Screens with a native header should pass `['left', 'right']`. */
  edges?: readonly Edge[];
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Root container of every screen: themed background, safe area and max content width. */
export function Screen({ children, edges = DEFAULT_EDGES, padded = false, style }: ScreenProps) {
  const theme = useTheme();
  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={[styles.content, padded && styles.padded, style]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center' },
  content: { flex: 1, width: '100%', maxWidth: MaxContentWidth },
  padded: { paddingHorizontal: Spacing.three },
});
