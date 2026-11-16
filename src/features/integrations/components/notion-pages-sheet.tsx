import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Check, FileText } from '@/shared/icons';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import { strings } from '@/shared/strings';
import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { Button, SearchField, Sheet, ThemedText } from '@/shared/ui';
import type { NotionPageOption } from '@/shared/types/api';

import { useGetNotionPagesQuery } from '../api/integrations-api';

const SEARCH_DEBOUNCE_MS = 300;
const EMOJI_SIZE = 18;

interface NotionPagesSheetProps {
  visible: boolean;
  selectedId: string | null;
  onSelect: (page: NotionPageOption) => void;
  /** Re-opens Notion's consent page so the user can share more pages. */
  onSharePages: () => void;
  onClose: () => void;
}

function PageRow({ page, selected, onPress }: { page: NotionPageOption; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  const title = page.title || strings.integrations.untitledPage;
  // Workspace icons can be image URLs; only emoji are drawn, the rest get the page glyph.
  const isEmoji = page.icon !== null && !page.icon.startsWith('http');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: selected ? theme.accentSoft : pressed ? theme.backgroundSelected : 'transparent' },
      ]}>
      <View style={styles.icon}>
        {isEmoji ? (
          <ThemedText style={styles.emoji}>{page.icon}</ThemedText>
        ) : (
          <FileText color={theme.textSecondary} size={IconSize.medium} />
        )}
      </View>
      <ThemedText type={selected ? 'smallBold' : 'small'} numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      {selected && <Check color={theme.accent} size={IconSize.medium} />}
    </Pressable>
  );
}

/** Picks the Notion page recordings are written under (pages shared with the connection). */
export function NotionPagesSheet({ visible, selectedId, onSelect, onSharePages, onClose }: NotionPagesSheetProps) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const { data: pages, isFetching } = useGetNotionPagesQuery(debounced, {
    skip: !visible,
    refetchOnMountOrArgChange: true,
  });

  return (
    <Sheet visible={visible} onClose={onClose} title={strings.integrations.pagesTitle}>
      <SearchField value={query} onChangeText={setQuery} placeholder={strings.integrations.pagesSearch} />
      <View style={styles.list}>
        {pages === undefined || (isFetching && pages.length === 0) ? (
          <ActivityIndicator color={theme.accent} style={styles.loading} />
        ) : pages.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
            {strings.integrations.pagesEmpty}
          </ThemedText>
        ) : (
          pages.map((page) => (
            <PageRow key={page.id} page={page} selected={page.id === selectedId} onPress={() => onSelect(page)} />
          ))
        )}
      </View>
      <Button label={strings.integrations.sharePages} variant="secondary" compact onPress={onSharePages} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.half, paddingVertical: Spacing.two },
  row: {
    minHeight: MinTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.two,
  },
  icon: { width: IconSize.large, alignItems: 'center' },
  emoji: { fontSize: EMOJI_SIZE, lineHeight: EMOJI_SIZE + 6 },
  title: { flex: 1 },
  loading: { padding: Spacing.four },
  empty: { padding: Spacing.three, textAlign: 'center' },
});
