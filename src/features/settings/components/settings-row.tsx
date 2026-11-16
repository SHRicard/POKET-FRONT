import { ChevronRight, type LucideIcon } from '@/shared/icons';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { IconSize, MinTouchSize, Radius, Spacing, useTheme, type Theme } from '@/shared/theme';
import { ThemedText, useSpotlightTarget } from '@/shared/ui';

type SettingsTone = 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

export const ICON_TILE_SIZE = 32;

function toneColors(tone: SettingsTone, theme: Theme): { background: string; foreground: string } {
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
      return { background: theme.backgroundSelected, foreground: theme.textSecondary };
  }
}

function IconTile({ icon: Icon, tone }: { icon: LucideIcon; tone: SettingsTone }) {
  const theme = useTheme();
  const { background, foreground } = toneColors(tone, theme);
  return (
    <View style={[styles.tile, { backgroundColor: background }]}>
      <Icon color={foreground} size={IconSize.small} />
    </View>
  );
}

interface BaseRowProps {
  icon: LucideIcon;
  tone?: SettingsTone;
  title: string;
  subtitle?: string;
}

interface SettingsRowProps extends BaseRowProps {
  /** Current value, shown under the title (long titles never have to wrap around it). */
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  /** Spotlight target id for the guided walkthrough. */
  spotlightId?: string;
}

/** Settings row: colored icon tile, title, current value under it, optional subtitle and chevron. */
export function SettingsRow({
  icon,
  tone = 'accent',
  title,
  subtitle,
  value,
  onPress,
  destructive = false,
  spotlightId,
}: SettingsRowProps) {
  const theme = useTheme();
  const spotlightRef = useSpotlightTarget(spotlightId);
  const titleColor = destructive ? theme.danger : theme.text;
  const content = (
    <>
      <IconTile icon={icon} tone={destructive ? 'danger' : tone} />
      <View style={styles.texts}>
        <ThemedText style={{ color: titleColor }}>{title}</ThemedText>
        {value && (
          <ThemedText type="small" themeColor="accent" numberOfLines={1}>
            {value}
          </ThemedText>
        )}
        {subtitle && (
          <ThemedText type="caption" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        )}
      </View>
      {onPress && !destructive && <ChevronRight color={theme.textSecondary} size={IconSize.medium} />}
    </>
  );

  if (!onPress) {
    return (
      <View ref={spotlightRef} style={styles.row}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      ref={spotlightRef}
      accessibilityRole="button"
      accessibilityLabel={value ? `${title}: ${value}` : title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundSelected }]}>
      {content}
    </Pressable>
  );
}

interface SettingsSwitchRowProps extends BaseRowProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
}

/** Settings row with an on / off switch. */
export function SettingsSwitchRow({ icon, tone = 'accent', title, subtitle, value, onValueChange }: SettingsSwitchRowProps) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <IconTile icon={icon} tone={tone} />
      <View style={styles.texts}>
        <ThemedText>{title}</ThemedText>
        {subtitle && (
          <ThemedText type="caption" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        )}
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: theme.accent, false: theme.border }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MinTouchSize + Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  tile: {
    width: ICON_TILE_SIZE,
    height: ICON_TILE_SIZE,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: Spacing.half },
});
