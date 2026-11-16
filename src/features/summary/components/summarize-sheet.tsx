import { TemplatePickerSheet } from '@/features/templates';
import { getErrorMessage } from '@/shared/api';
import { notify } from '@/shared/lib/confirm';
import { strings } from '@/shared/strings';

import { useCreateSummaryMutation } from '../api/summary-api';

interface SummarizeSheetProps {
  recordingId: string;
  visible: boolean;
  selectedTemplateId?: string;
  onClose: () => void;
}

/** "Resumir con…": picks a template and requests a new summary version. */
export function SummarizeSheet({ recordingId, visible, selectedTemplateId, onClose }: SummarizeSheetProps) {
  const [createSummary] = useCreateSummaryMutation();

  const summarize = async (templateId: string) => {
    const result = await createSummary({ id: recordingId, template_id: templateId });
    if (result.error) notify(strings.summary.failedTitle, getErrorMessage(result.error));
  };

  return (
    <TemplatePickerSheet
      visible={visible}
      selectedId={selectedTemplateId}
      onSelect={(templateId) => void summarize(templateId)}
      onClose={onClose}
    />
  );
}
