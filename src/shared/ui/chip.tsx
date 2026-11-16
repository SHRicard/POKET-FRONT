import type { LucideIcon } from '@/shared/icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconSize, Radius, Spacing, useTheme, type Theme } from '@/shared/theme';

import { ThemedText } from './themed-text';

export type ChipTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

interface ChipProps {
  label: string;
  tone?: ChipTone;
  icon?: LucideIcon;
  selected?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}

const HIT_SLOP = 6;

function toneColors(tone: ChipTone, theme: Theme): { background: string; foreground: string } {
  switch (tone) {
    case 'accent':
      return { background: theme.accentSoft, foreground: theme.accent };
    case 'success':
      return { background: theme.successSoft, foreground: theme.success };
    case 'warning':
      return { background: theme.warningSoft, foreground: theme.warning };
    case 'danger':
      return { background: theme.dangerSoft, foreground: theme.danger };
    case 'neutral':
      return { background: theme.backgroundElement, foreground: theme.textSecondary };
  }
}

/** Small pill used for statuses, tags, filters and suggestions. Pressable when `onPress` is set. */
export function Chip({
  label,
  tone = 'neutral',
  icon: Icon,
  selected = false,
  onPress,
  accessibilityLabel,
}: ChipProps) {
  const theme = useTheme();
  const { background, foreground } = toneColors(selected ? 'accent' : tone, theme);
  const content = (
    <>
      {Icon && <Icon color={foreground} size={IconSize.small} />}
      <ThemedText type="caption" style={{ color: foreground }} numberOfLines={1}>
        {label}
      </ThemedText>
    </>
  );

  if (!onPress) {
    return <View style={[styles.base, { backgroundColor: background }]}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      hitSlop={HIT_SLOP}
      onPress={onPress}
      style={[styles.base, styles.pressable, { backgroundColor: background }]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
    maxWidth: '100%',
  },
  pressable: {
    paddingHorizontal: Spacing.two + Spacing.one,
    paddingVertical: Spacing.one + Spacing.half,
  },
});
