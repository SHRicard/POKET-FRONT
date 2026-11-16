import { strings } from '@/shared/strings';
import type { Template } from '@/shared/types/api';

type TemplateLabelSource = Pick<Template, 'id' | 'name' | 'description' | 'is_system'>;

/** Built-in templates come from the backend in English: show them in the app language. */
function systemCopy(template: TemplateLabelSource) {
  if (!template.is_system) return undefined;
  const copies = strings.templates.systemTemplates;
  return Object.hasOwn(copies, template.id) ? copies[template.id] : undefined;
}

export function getTemplateName(template: TemplateLabelSource): string {
  return systemCopy(template)?.name ?? template.name;
}

export function getTemplateDescription(template: TemplateLabelSource): string | undefined {
  return systemCopy(template)?.description ?? template.description;
}
