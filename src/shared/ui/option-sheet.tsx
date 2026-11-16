import { Check, type LucideIcon } from '@/shared/icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';

import { Sheet } from './sheet';
import { ThemedText } from './themed-text';

export interface SheetOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: LucideIcon;
  destructive?: boolean;
}

interface OptionSheetProps<T extends string> {
  visible: boolean;
  title?: string;
  options: readonly SheetOption<T>[];
  /** Currently selected value (shows a check mark); omit for action menus. */
  selected?: T;
  onSelect: (value: T) => void;
  onClose: () => void;
}

/** Bottom sheet listing options: used both as a picker and as an action menu. */
export function OptionSheet<T extends string>({
  visible,
  title,
  options,
  selected,
  onSelect,
  onClose,
}: OptionSheetProps<T>) {
  const theme = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {options.map(({ value, label, description, icon: Icon, destructive }) => {
        const color = destructive ? theme.danger : theme.text;
        const isSelected = selected === value;
        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: isSelected }}
            onPress={() => {
              onClose();
              onSelect(value);
            }}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundElement }]}>
            {Icon && <Icon color={color} size={IconSize.medium} />}
            <View style={styles.texts}>
              <ThemedText style={{ color }}>{label}</ThemedText>
              {description && (
                <ThemedText type="caption" themeColor="textSecondary">
                  {description}
                </ThemedText>
              )}
            </View>
            {isSelected && <Check color={theme.accent} size={IconSize.medium} />}
          </Pressable>
        );
      })}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MinTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.medium,
  },
  texts: { flex: 1 },
});
