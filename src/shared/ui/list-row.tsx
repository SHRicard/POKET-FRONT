import { ChevronRight, type LucideIcon } from '@/shared/icons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { IconSize, MinTouchSize, Spacing, useTheme } from '@/shared/theme';

import { ThemedText } from './themed-text';

interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Short value shown on the right (e.g. the current selection). */
  value?: string;
  icon?: LucideIcon;
  destructive?: boolean;
  onPress?: () => void;
  right?: ReactNode;
}

const MAX_VALUE_WIDTH = '45%';

/** Row used by settings-like lists: icon, title/subtitle, value and chevron. */
export function ListRow({
  title,
  subtitle,
  value,
  icon: Icon,
  destructive = false,
  onPress,
  right,
}: ListRowProps) {
  const theme = useTheme();
  const color = destructive ? theme.danger : theme.text;
  const showChevron = onPress !== undefined && right === undefined && !destructive;
  const content = (
    <>
      {Icon && <Icon color={color} size={IconSize.medium} />}
      <View style={styles.texts}>
        <ThemedText style={{ color }}>{title}</ThemedText>
        {subtitle && (
          <ThemedText type="caption" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        )}
      </View>
      {value && (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.value}>
          {value}
        </ThemedText>
      )}
      {right}
      {showChevron && <ChevronRight color={theme.textSecondary} size={IconSize.medium} />}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${title}: ${value}` : title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundSelected }]}>
      {content}
    </Pressable>
  );
}

interface SwitchRowProps {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

export function SwitchRow({ title, subtitle, value, onValueChange, disabled }: SwitchRowProps) {
  const theme = useTheme();
  return (
    <ListRow
      title={title}
      subtitle={subtitle}
      right={
        <Switch
          accessibilityLabel={title}
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
          trackColor={{ true: theme.accent, false: theme.border }}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MinTouchSize + Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  texts: { flex: 1 },
  value: { maxWidth: MAX_VALUE_WIDTH },
});
