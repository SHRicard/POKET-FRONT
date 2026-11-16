import { FileText } from '@/shared/icons';
import { useState } from 'react';

import type { PlayerController } from '@/features/player';
import { getErrorMessage, getPipelineErrorMessage, hasErrorCode } from '@/shared/api';
import { strings } from '@/shared/strings';
import { EmptyState, ErrorState, LoadingState } from '@/shared/ui';
import type { Recording, StepStatus } from '@/shared/types/api';

import { useGetTranscriptQuery } from '../api/transcript-api';
import { RetranscribeSheet } from './retranscribe-sheet';
import { TranscriptView } from './transcript-view';

interface TranscriptTabProps {
  recording: Recording;
  player: PlayerController;
}

const TRANSCRIPT_NOT_FOUND = 'transcript_not_found';
const ACTIVE_STATUSES: readonly StepStatus[] = ['queued', 'processing'];

/** "Transcripción" tab of a recording: handles processing / empty / error states. */
export function TranscriptTab({ recording, player }: TranscriptTabProps) {
  const [isRetranscribeOpen, setRetranscribeOpen] = useState(false);
  const isTranscribing = ACTIVE_STATUSES.includes(recording.transcription_status);
  const isUploaded = recording.upload_status === 'uploaded';
  const { data: transcript, error, isLoading, refetch } = useGetTranscriptQuery(recording.id, {
    skip: isTranscribing,
  });
  const openRetranscribe = () => setRetranscribeOpen(true);

  const renderBody = () => {
    if (isTranscribing) return <LoadingState message={strings.transcript.processing} />;
    if (isLoading) return <LoadingState />;
    if (recording.transcription_status === 'failed') {
      return (
        <ErrorState
          title={strings.transcript.failedTitle}
          message={getPipelineErrorMessage(recording.error)}
          onRetry={openRetranscribe}
        />
      );
    }
    if (transcript) {
      return (
        <TranscriptView
          transcript={transcript}
          player={player}
          onRetranscribe={openRetranscribe}
          speakerSuggestions={recording.calendar_event?.attendees}
        />
      );
    }
    if (error && !hasErrorCode(error, TRANSCRIPT_NOT_FOUND)) {
      return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;
    }
    return (
      <EmptyState
        icon={FileText}
        title={strings.transcript.emptyTitle}
        message={isUploaded ? strings.transcript.emptyMessage : strings.transcript.waitingUpload}
        actionLabel={isUploaded ? strings.transcript.transcribeNow : undefined}
        onAction={openRetranscribe}
      />
    );
  };

  return (
    <>
      {renderBody()}
      <RetranscribeSheet
        recordingId={recording.id}
        visible={isRetranscribeOpen}
        currentLanguage={recording.language}
        onClose={() => setRetranscribeOpen(false)}
      />
    </>
  );
}
