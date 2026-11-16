import { AUTO_LANGUAGE, LanguagePickerSheet } from '@/features/settings';
import { getErrorMessage } from '@/shared/api';
import { notify } from '@/shared/lib/confirm';
import { strings } from '@/shared/strings';

import { useRetranscribeMutation } from '../api/transcript-api';

interface RetranscribeSheetProps {
  recordingId: string;
  visible: boolean;
  currentLanguage?: string;
  onClose: () => void;
}

/** Language picker that re-runs the transcription (and then the summary) of a recording. */
export function RetranscribeSheet({ recordingId, visible, currentLanguage, onClose }: RetranscribeSheetProps) {
  const [retranscribe] = useRetranscribeMutation();

  const start = async (language: string) => {
    const result = await retranscribe({
      id: recordingId,
      language: language === AUTO_LANGUAGE ? undefined : language,
    });
    if (result.error) notify(strings.transcript.failedTitle, getErrorMessage(result.error));
  };

  return (
    <LanguagePickerSheet
      visible={visible}
      title={strings.transcript.retranscribeTitle}
      selected={currentLanguage}
      onSelect={(language) => void start(language)}
      onClose={onClose}
    />
  );
}
