import { Pressable, StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

import type { TaskFilter, TaskSummary } from '../model/task-summary';

interface TaskFilterTilesProps {
  summary: TaskSummary;
  value: TaskFilter;
  onChange: (filter: TaskFilter) => void;
}

const COUNT_TILE_SIZE = 30;

/** Pendientes / Vencen pronto / Hechas tiles with their counters; the selected one is outlined. */
export function TaskFilterTiles({ summary, value, onChange }: TaskFilterTilesProps) {
  const theme = useTheme();
  const tiles: { filter: TaskFilter; label: string; count: number; color: string; soft: string }[] = [
    { filter: 'open', label: strings.tasks.pending, count: summary.pending, color: theme.accent, soft: theme.accentSoft },
    { filter: 'soon', label: strings.tasks.dueSoonFilter, count: summary.soon, color: theme.warning, soft: theme.warningSoft },
    { filter: 'done', label: strings.tasks.done, count: summary.done, color: theme.success, soft: theme.successSoft },
  ];

  return (
    <View style={styles.row} role="tablist">
      {tiles.map((tile) => {
        const selected = tile.filter === value;
        return (
          <Pressable
            key={tile.filter}
            role="tab"
            accessibilityLabel={strings.tasks.filterCount(tile.label, tile.count)}
            accessibilityState={{ selected }}
            onPress={() => onChange(tile.filter)}
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: pressed || selected ? theme.backgroundSelected : theme.backgroundElement,
                borderColor: selected ? tile.color : 'transparent',
              },
            ]}>
            <View style={[styles.count, { backgroundColor: tile.soft }]}>
              <ThemedText type="smallBold" style={[styles.countText, { color: tile.color }]}>
                {tile.count}
              </ThemedText>
            </View>
            <ThemedText type="caption" style={styles.label} numberOfLines={1}>
              {tile.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.three },
  tile: {
    flex: 1,
    minHeight: MinTouchSize,
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.medium,
    borderWidth: 1,
  },
  count: {
    minWidth: COUNT_TILE_SIZE,
    height: COUNT_TILE_SIZE,
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontVariant: ['tabular-nums'] },
  label: { fontWeight: 600 },
});
