import { StyleSheet, View } from 'react-native';

import type { LucideIcon } from '@/shared/icons';
import { IconSize, Radius, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

const TILE_SIZE = 44;
const LETTER_SIZE = 22;

type ProviderTileProps =
  /** A brand initial drawn in our own type (no third-party logo files in the app). */
  | { letter: string; icon?: never; muted?: boolean }
  | { icon: LucideIcon; letter?: never; muted?: boolean };

/** Square identity tile of an integration. */
export function ProviderTile({ letter, icon: Icon, muted = false }: ProviderTileProps) {
  const theme = useTheme();
  const background = muted ? theme.backgroundSelected : theme.text;
  const foreground = muted ? theme.textSecondary : theme.background;
  return (
    <View style={[styles.tile, { backgroundColor: background }]}>
      {Icon ? (
        <Icon color={foreground} size={IconSize.medium} />
      ) : (
        <ThemedText style={[styles.letter, { color: foreground }]}>{letter}</ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { fontSize: LETTER_SIZE, lineHeight: LETTER_SIZE + 4, fontWeight: '800' },
});
