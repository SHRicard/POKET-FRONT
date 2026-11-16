import { Plus, X } from '@/shared/icons';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { Chip, PromptSheet } from '@/shared/ui';

import { TAG_MAX_LENGTH } from '../constants';

interface TagsEditorProps {
  tags: readonly string[];
  onChange: (tags: string[]) => void;
}

function normalizeTag(raw: string): string {
  return raw.trim().replace(/^#+/, '').toLowerCase();
}

/** Horizontal strip of tags: tap a tag to remove it, "+" to add one. */
export function TagsEditor({ tags, onChange }: TagsEditorProps) {
  const [isAdding, setAdding] = useState(false);

  const addTag = (raw: string) => {
    const tag = normalizeTag(raw);
    if (tag.length > 0 && !tags.includes(tag)) onChange([...tags, tag]);
  };

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.content}>
        {tags.map((tag) => (
          <Chip
            key={tag}
            label={`#${tag}`}
            icon={X}
            accessibilityLabel={strings.detail.removeTag(tag)}
            onPress={() => onChange(tags.filter((candidate) => candidate !== tag))}
          />
        ))}
        <Chip label={strings.detail.addTag} icon={Plus} tone="accent" onPress={() => setAdding(true)} />
      </ScrollView>
      <PromptSheet
        visible={isAdding}
        title={strings.detail.addTag}
        placeholder={strings.detail.tagPlaceholder}
        maxLength={TAG_MAX_LENGTH}
        confirmLabel={strings.common.add}
        onSubmit={addTag}
        onClose={() => setAdding(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  content: { gap: Spacing.two, alignItems: 'center' },
});
