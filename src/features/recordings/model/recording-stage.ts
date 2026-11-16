import type { Recording, RecordingStatus, StepStatus } from '@/shared/types/api';

/** Single user-facing state derived from the three pipeline statuses of a recording. */
export type RecordingStage = 'pending' | 'uploading' | 'transcribing' | 'summarizing' | 'ready' | 'error';

type PipelineState = Pick<
  Recording,
  'upload_status' | 'transcription_status' | 'summarization_status'
>;

const ACTIVE_STEP_STATUSES: readonly StepStatus[] = ['queued', 'processing'];

function isStepActive(status: StepStatus): boolean {
  return ACTIVE_STEP_STATUSES.includes(status);
}

/** True while the backend is still working on the recording (the UI must keep polling). */
export function isRecordingProcessing(recording: PipelineState): boolean {
  return isStepActive(recording.transcription_status) || isStepActive(recording.summarization_status);
}

export function getRecordingStage(recording: PipelineState): RecordingStage {
  const hasFailed =
    recording.upload_status === 'failed' ||
    recording.transcription_status === 'failed' ||
    recording.summarization_status === 'failed';
  if (hasFailed) return 'error';
  if (recording.upload_status === 'pending') return 'pending';
  if (recording.upload_status === 'uploading') return 'uploading';
  if (isStepActive(recording.transcription_status)) return 'transcribing';
  if (isStepActive(recording.summarization_status)) return 'summarizing';
  if (recording.transcription_status === 'none') return 'pending';
  return 'ready';
}

/** Compact signature used to detect that the pipeline moved since the last poll. */
export function pipelineSignature(state: PipelineState | RecordingStatus): string {
  return `${state.upload_status}|${state.transcription_status}|${state.summarization_status}`;
}

/** The recording is being uploaded or processed right now. */
export function isRecordingWorking(stage: RecordingStage): boolean {
  return stage === 'uploading' || stage === 'transcribing' || stage === 'summarizing';
}
