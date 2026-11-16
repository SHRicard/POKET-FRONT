import { Filter, X } from '@/shared/icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

interface ActiveFiltersBarProps {
  searchText: string;
  favoritesOnly: boolean;
  onClear: () => void;
}

function describeFilters(query: string, favoritesOnly: boolean): string {
  if (favoritesOnly && query.length > 0) return strings.recordings.filteringFavoritesSearch(query);
  if (favoritesOnly) return strings.recordings.filteringFavorites;
  return strings.recordings.filteringSearch(query);
}

/** Says which filters are on and offers one tap back to the full library. Hidden without filters. */
export function ActiveFiltersBar({ searchText, favoritesOnly, onClear }: ActiveFiltersBarProps) {
  const theme = useTheme();
  const query = searchText.trim();
  if (query.length === 0 && !favoritesOnly) return null;

  return (
    <View style={[styles.bar, { backgroundColor: theme.accentSoft }]}>
      <Filter color={theme.accent} size={IconSize.small} />
      <ThemedText type="caption" style={[styles.label, { color: theme.accent }]} numberOfLines={1}>
        {describeFilters(query, favoritesOnly)}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.recordings.clearFilters}
        onPress={onClear}
        hitSlop={Spacing.two}
        style={({ pressed }) => [
          styles.clear,
          { backgroundColor: theme.accent, opacity: pressed ? 0.8 : 1 },
        ]}>
        <ThemedText type="caption" themeColor="onAccent" style={styles.clearText}>
          {strings.recordings.clearFilters}
        </ThemedText>
        <X color={theme.onAccent} size={IconSize.small} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.three,
    marginTop: Spacing.three,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
    minHeight: MinTouchSize,
    borderRadius: Radius.medium,
  },
  label: { flex: 1, fontWeight: 600 },
  clear: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingLeft: Spacing.two + Spacing.one,
    paddingRight: Spacing.two,
    paddingVertical: Spacing.one + Spacing.half,
    borderRadius: Radius.pill,
  },
  clearText: { fontWeight: 700 },
});
