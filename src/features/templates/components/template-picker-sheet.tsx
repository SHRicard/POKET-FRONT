import { strings } from '@/shared/strings';
import { OptionSheet, type SheetOption } from '@/shared/ui';

import { useGetTemplatesQuery } from '../api/templates-api';
import { getTemplateDescription, getTemplateName } from '../model/template-label';

interface TemplatePickerSheetProps {
  visible: boolean;
  selectedId?: string;
  onSelect: (templateId: string) => void;
  onClose: () => void;
}

/** Bottom sheet to choose one of the available (system + custom) templates. */
export function TemplatePickerSheet({ visible, selectedId, onSelect, onClose }: TemplatePickerSheetProps) {
  const { data: templates = [] } = useGetTemplatesQuery();
  const options: SheetOption<string>[] = templates.map((template) => ({
    value: template.id,
    label: getTemplateName(template),
    description: getTemplateDescription(template),
  }));

  return (
    <OptionSheet
      visible={visible}
      title={strings.summary.pickTemplate}
      options={options}
      selected={selectedId}
      onSelect={onSelect}
      onClose={onClose}
    />
  );
}
