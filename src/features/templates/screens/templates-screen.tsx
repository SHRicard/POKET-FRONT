import { Plus } from '@/shared/icons';
import { useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/shared/api';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { Button, Chip, ErrorState, ListRow, LoadingState, Screen, SectionHeader, ThemedText } from '@/shared/ui';
import type { Template } from '@/shared/types/api';

import { useGetTemplatesQuery } from '../api/templates-api';
import { getTemplateDescription, getTemplateName } from '../model/template-label';
import { TemplateEditorSheet } from '../components/template-editor-sheet';

const SCREEN_EDGES = ['left', 'right', 'bottom'] as const;

type EditorState = { open: false } | { open: true; template: Template | null };

interface TemplateSectionData {
  title: string;
  emptyMessage?: string;
  data: Template[];
}

function describeTemplate(template: Template): string {
  const sectionCount = strings.templates.sectionCount(template.sections.length);
  const description = getTemplateDescription(template);
  return description ? `${description} · ${sectionCount}` : sectionCount;
}

export function TemplatesScreen() {
  const { data: templates, error, isLoading, refetch, isFetching } = useGetTemplatesQuery();
  const [editor, setEditor] = useState<EditorState>({ open: false });

  if (isLoading) return <LoadingState />;
  if (!templates) {
    return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  const sections: TemplateSectionData[] = [
    {
      title: strings.templates.custom,
      emptyMessage: strings.templates.emptyCustom,
      data: templates.filter((template) => !template.is_system),
    },
    { title: strings.templates.system, data: templates.filter((template) => template.is_system) },
  ];

  return (
    <Screen edges={SCREEN_EDGES}>
      <SectionList
        sections={sections}
        keyExtractor={(template) => template.id}
        refreshing={isFetching}
        onRefresh={() => void refetch()}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <View>
            <SectionHeader title={section.title} />
            {section.data.length === 0 && section.emptyMessage && (
              <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
                {section.emptyMessage}
              </ThemedText>
            )}
          </View>
        )}
        renderItem={({ item }) =>
          item.is_system ? (
            <ListRow
              title={getTemplateName(item)}
              subtitle={describeTemplate(item)}
              right={<Chip label={strings.templates.systemBadge} />}
            />
          ) : (
            <ListRow
              title={getTemplateName(item)}
              subtitle={describeTemplate(item)}
              onPress={() => setEditor({ open: true, template: item })}
            />
          )
        }
        ListFooterComponent={
          <Button
            label={strings.templates.newTemplate}
            icon={Plus}
            onPress={() => setEditor({ open: true, template: null })}
            style={styles.newButton}
          />
        }
      />
      <TemplateEditorSheet
        visible={editor.open}
        template={editor.open ? editor.template : null}
        onClose={() => setEditor({ open: false })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  newButton: { margin: Spacing.three },
});
