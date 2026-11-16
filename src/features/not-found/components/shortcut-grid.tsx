import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AudioLines, ListChecks, MessagesSquare, Settings, type LucideIcon } from '@/shared/icons';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

interface Shortcut {
  key: string;
  icon: LucideIcon;
  label: string;
  href: Href;
}

const ITEM_MIN_HEIGHT = 64;
const ICON_BUBBLE_SIZE = 36;
const PRESSED_OPACITY = 0.75;
/** Two items per row: each takes a bit less than half, the gap fills the rest. */
const ITEM_BASIS = '40%';

const getShortcuts = (): Shortcut[] => [
  { key: 'recordings', icon: AudioLines, label: strings.tabs.recordings, href: '/' },
  { key: 'tasks', icon: ListChecks, label: strings.tabs.tasks, href: '/tasks' },
  { key: 'ask', icon: MessagesSquare, label: strings.tabs.ask, href: '/ask' },
  { key: 'settings', icon: Settings, label: strings.tabs.settings, href: '/settings' },
];

/**
 * The main tabs, two per row, so a broken link is never a dead end. Each one replaces the 404
 * screen (going back does not return to it).
 */
export function ShortcutGrid() {
  const theme = useTheme();

  return (
    <View style={styles.grid}>
      {getShortcuts().map(({ key, icon: Icon, label, href }) => (
        <Pressable
          key={key}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => router.replace(href)}
          style={({ pressed }) => [
            styles.item,
            { backgroundColor: theme.backgroundElement, opacity: pressed ? PRESSED_OPACITY : 1 },
          ]}>
          <View style={[styles.iconBubble, { backgroundColor: theme.accentSoft }]}>
            <Icon size={IconSize.medium} color={theme.accent} />
          </View>
          <ThemedText type="smallBold" numberOfLines={1} style={styles.label}>
            {label}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  item: {
    flexGrow: 1,
    flexBasis: ITEM_BASIS,
    minHeight: ITEM_MIN_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.large,
  },
  iconBubble: {
    width: ICON_BUBBLE_SIZE,
    height: ICON_BUBBLE_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flexShrink: 1 },
});
