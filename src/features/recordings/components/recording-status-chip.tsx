import { strings } from '@/shared/strings';
import { Chip, type ChipTone } from '@/shared/ui';
import type { Recording } from '@/shared/types/api';

import { getRecordingStage, type RecordingStage } from '../model/recording-stage';

const STAGE_TONES: Record<RecordingStage, ChipTone> = {
  pending: 'neutral',
  uploading: 'accent',
  transcribing: 'accent',
  summarizing: 'accent',
  ready: 'success',
  error: 'danger',
};

interface RecordingStatusChipProps {
  recording: Pick<Recording, 'upload_status' | 'transcription_status' | 'summarization_status'>;
}

export function RecordingStatusChip({ recording }: RecordingStatusChipProps) {
  const stage = getRecordingStage(recording);
  return <Chip label={strings.recordings.status[stage]} tone={STAGE_TONES[stage]} />;
}
