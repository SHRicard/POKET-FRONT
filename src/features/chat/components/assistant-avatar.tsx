import { Image, StyleSheet, View } from 'react-native';

import { Radius, useTheme } from '@/shared/theme';

const AVATAR_SIZE = 32;
const LARGE_AVATAR_SIZE = 64;
/** Share of the circle taken by the mark, so it does not touch the edge. */
const ICON_SCALE = 0.62;

/** Transparent useTeam mark (`assets/icons`); 256 px is sharp for both sizes on 3x screens. */
const ICON = require('../../../../assets/icons/useteam-pocket-icono-color-256.png');

/** Round useTeam badge that identifies the assistant's messages. */
export function AssistantAvatar({ large = false }: { large?: boolean }) {
  const theme = useTheme();
  const size = large ? LARGE_AVATAR_SIZE : AVATAR_SIZE;
  const iconSize = Math.round(size * ICON_SCALE);

  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.circle,
        { width: size, height: size, backgroundColor: theme.backgroundElement, borderColor: theme.border },
      ]}>
      <Image
        source={ICON}
        accessibilityIgnoresInvertColors
        style={{ width: iconSize, height: iconSize }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
