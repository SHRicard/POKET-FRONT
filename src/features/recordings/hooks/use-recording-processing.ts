import { useEffect } from 'react';

import { api, LIST_ID } from '@/shared/api';
import { PROCESSING_POLL_INTERVAL_MS } from '@/shared/lib/constants';
import { useAppDispatch } from '@/shared/store';
import type { Recording } from '@/shared/types/api';

import { useGetRecordingStatusQuery } from '../api/recordings-api';
import { isRecordingProcessing, pipelineSignature } from '../model/recording-stage';

/**
 * While a recording is being transcribed / summarized, polls `GET /recordings/:id/status`
 * and, whenever the pipeline moves, refreshes everything derived from it (recording,
 * transcript, summaries and tasks).
 */
export function useRecordingProcessing(recording: Recording | undefined): void {
  const dispatch = useAppDispatch();
  const recordingId = recording?.id;
  const isProcessing = recording !== undefined && isRecordingProcessing(recording);

  const { data: status } = useGetRecordingStatusQuery(recordingId ?? '', {
    skip: !isProcessing,
    pollingInterval: PROCESSING_POLL_INTERVAL_MS,
  });

  const knownSignature = recording ? pipelineSignature(recording) : null;
  const polledSignature = status ? pipelineSignature(status) : null;

  useEffect(() => {
    if (!recordingId || !polledSignature || polledSignature === knownSignature) return;
    dispatch(
      api.util.invalidateTags([
        { type: 'Recording', id: recordingId },
        { type: 'Recording', id: LIST_ID },
        { type: 'Transcript', id: recordingId },
        { type: 'Summary', id: recordingId },
        { type: 'ActionItem', id: LIST_ID },
      ]),
    );
  }, [dispatch, recordingId, polledSignature, knownSignature]);
}
