import { Plus, Trash2 } from '@/shared/icons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/shared/api';
import { confirm } from '@/shared/lib/confirm';
import { strings } from '@/shared/strings';
import { IconSize, Spacing } from '@/shared/theme';
import { Button, Card, IconButton, Sheet, TextField, ThemedText } from '@/shared/ui';
import type { Template, TemplateDraft, TemplateSection } from '@/shared/types/api';

import {
  useCreateTemplateMutation,
  useDeleteTemplateMutation,
  useUpdateTemplateMutation,
} from '../api/templates-api';
import { draftFromTemplate, EMPTY_SECTION, normalizeDraft, validateDraft } from '../model/template-draft';

interface TemplateEditorSheetProps {
  visible: boolean;
  /** Template being edited, or `null` to create a new one. */
  template: Template | null;
  onClose: () => void;
}

interface SectionEditorProps {
  index: number;
  section: TemplateSection;
  canRemove: boolean;
  onChange: (index: number, patch: Partial<TemplateSection>) => void;
  onRemove: (index: number) => void;
}

function SectionEditor({ index, section, canRemove, onChange, onRemove }: SectionEditorProps) {
  return (
    <Card>
      <View style={styles.sectionHeader}>
        {/* TextField's `style` reaches the inner input: the wrapper takes the row's free width. */}
        <View style={styles.sectionTitle}>
          <TextField
            value={section.title}
            onChangeText={(title) => onChange(index, { title })}
            placeholder={strings.templates.sectionTitle}
          />
        </View>
        {canRemove && (
          <IconButton
            icon={Trash2}
            size={IconSize.medium}
            color="danger"
            accessibilityLabel={strings.templates.removeSection}
            onPress={() => onRemove(index)}
          />
        )}
      </View>
      <TextField
        value={section.instructions}
        onChangeText={(instructions) => onChange(index, { instructions })}
        placeholder={strings.templates.sectionInstructions}
        multiline
      />
    </Card>
  );
}

function TemplateEditorForm({ template, onClose }: Omit<TemplateEditorSheetProps, 'visible'>) {
  const [draft, setDraft] = useState<TemplateDraft>(() => draftFromTemplate(template));
  const [formError, setFormError] = useState<string | null>(null);
  const [createTemplate, createState] = useCreateTemplateMutation();
  const [updateTemplate, updateState] = useUpdateTemplateMutation();
  const [deleteTemplate, deleteState] = useDeleteTemplateMutation();
  const isSaving = createState.isLoading || updateState.isLoading;

  const changeSection = (index: number, patch: Partial<TemplateSection>) => {
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section, position) =>
        position === index ? { ...section, ...patch } : section,
      ),
    }));
  };

  const removeSection = (index: number) => {
    setDraft((current) => ({
      ...current,
      sections: current.sections.filter((_, position) => position !== index),
    }));
  };

  const addSection = () => {
    setDraft((current) => ({ ...current, sections: [...current.sections, { ...EMPTY_SECTION }] }));
  };

  const save = async () => {
    const normalized = normalizeDraft(draft);
    const validationError = validateDraft(normalized);
    if (validationError) {
      setFormError(validationError);
      return;
    }
    const result = template
      ? await updateTemplate({ id: template.id, draft: normalized })
      : await createTemplate(normalized);
    if (result.error) setFormError(getErrorMessage(result.error));
    else onClose();
  };

  const remove = async () => {
    if (!template) return;
    const accepted = await confirm({
      title: strings.templates.deleteConfirm,
      confirmLabel: strings.common.delete,
      destructive: true,
    });
    if (!accepted) return;
    const result = await deleteTemplate(template.id);
    if (result.error) setFormError(getErrorMessage(result.error));
    else onClose();
  };

  return (
    <>
      <TextField
        label={strings.templates.name}
        value={draft.name}
        onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
      />
      <TextField
        label={strings.templates.description}
        value={draft.description ?? ''}
        onChangeText={(description) => setDraft((current) => ({ ...current, description }))}
      />
      <ThemedText type="smallBold" themeColor="textSecondary">
        {strings.templates.sections}
      </ThemedText>
      {draft.sections.map((section, index) => (
        <SectionEditor
          // Sections have no id; they are only ever edited in place, appended or removed.
          key={index}
          index={index}
          section={section}
          canRemove={draft.sections.length > 1}
          onChange={changeSection}
          onRemove={removeSection}
        />
      ))}
      <Button label={strings.templates.addSection} icon={Plus} variant="secondary" onPress={addSection} />
      {formError && (
        <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
          {formError}
        </ThemedText>
      )}
      <Button label={strings.common.save} onPress={() => void save()} loading={isSaving} />
      {template && (
        <Button
          label={strings.common.delete}
          icon={Trash2}
          variant="danger"
          onPress={() => void remove()}
          loading={deleteState.isLoading}
        />
      )}
    </>
  );
}

/** Create / edit sheet for custom templates (name, description and sections). */
export function TemplateEditorSheet({ visible, template, onClose }: TemplateEditorSheetProps) {
  const title = template ? strings.templates.editTemplate : strings.templates.newTemplate;
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {visible && <TemplateEditorForm template={template} onClose={onClose} />}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  sectionTitle: { flex: 1 },
});
