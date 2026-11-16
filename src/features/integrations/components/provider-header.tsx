import { StyleSheet, View } from 'react-native';

import type { LucideIcon } from '@/shared/icons';
import { strings } from '@/shared/strings';
import { Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

import { ProviderTile } from './provider-tile';

type ProviderHeaderProps = {
  name: string;
  isConnected: boolean;
} & ({ letter: string; icon?: never } | { icon: LucideIcon; letter?: never });

/** Identity tile, name and connected / not connected status of an integration card. */
export function ProviderHeader({ name, isConnected, letter, icon }: ProviderHeaderProps) {
  const theme = useTheme();
  const statusColor = isConnected ? theme.success : theme.textSecondary;
  return (
    <View style={styles.header}>
      {icon ? <ProviderTile icon={icon} /> : <ProviderTile letter={letter} />}
      <View style={styles.texts}>
        <ThemedText type="default" style={styles.name}>
          {name}
        </ThemedText>
        <View style={styles.status}>
          <View style={[styles.dot, { backgroundColor: statusColor }]} />
          <ThemedText type="caption" style={{ color: statusColor }}>
            {isConnected ? strings.integrations.connected : strings.integrations.notConnected}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  texts: { flex: 1, gap: Spacing.half },
  name: { fontWeight: '700' },
  status: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  dot: { width: Spacing.two, height: Spacing.two, borderRadius: Radius.pill },
});
