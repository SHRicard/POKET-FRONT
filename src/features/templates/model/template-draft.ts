import { strings } from '@/shared/strings';
import type { Template, TemplateDraft, TemplateSection } from '@/shared/types/api';

export const EMPTY_SECTION: TemplateSection = { title: '', instructions: '' };

export function draftFromTemplate(template: Template | null): TemplateDraft {
  if (!template) return { name: '', description: '', sections: [{ ...EMPTY_SECTION }] };
  return {
    name: template.name,
    description: template.description ?? '',
    sections: template.sections.map((section) => ({ ...section })),
  };
}

/** Trims the draft and drops empty sections so it matches what the backend expects. */
export function normalizeDraft(draft: TemplateDraft): TemplateDraft {
  const description = draft.description?.trim();
  return {
    name: draft.name.trim(),
    description: description ? description : undefined,
    sections: draft.sections
      .map((section) => ({ title: section.title.trim(), instructions: section.instructions.trim() }))
      .filter((section) => section.title.length > 0 || section.instructions.length > 0),
  };
}

/** Returns the validation error to show, or `null` when the (normalized) draft can be saved. */
export function validateDraft(draft: TemplateDraft): string | null {
  if (draft.name.length === 0) return strings.templates.nameRequired;
  const hasCompleteSections =
    draft.sections.length > 0 &&
    draft.sections.every((section) => section.title.length > 0 && section.instructions.length > 0);
  return hasCompleteSections ? null : strings.templates.sectionsRequired;
}
