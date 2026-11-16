import { Search, X } from '@/shared/icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { strings } from '@/shared/strings';
import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';

interface SearchFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}

const INPUT_FONT_SIZE = 16;
const CLEAR_HIT_SLOP = 10;

export function SearchField({ value, onChangeText, placeholder }: SearchFieldProps) {
  const theme = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundElement }]}>
      <Search color={theme.textSecondary} size={IconSize.medium} />
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        style={[styles.input, { color: theme.text }]}
      />
      {value.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.common.clear}
          hitSlop={CLEAR_HIT_SLOP}
          onPress={() => onChangeText('')}>
          <X color={theme.textSecondary} size={IconSize.medium} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: MinTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
  },
  input: { flex: 1, fontSize: INPUT_FONT_SIZE, paddingVertical: Spacing.two },
});
