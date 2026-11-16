import { Sparkles } from '@/shared/icons';
import { useState } from 'react';

import { getErrorMessage, getPipelineErrorMessage } from '@/shared/api';
import { strings } from '@/shared/strings';
import { EmptyState, ErrorState, LoadingState } from '@/shared/ui';
import type { Recording, StepStatus } from '@/shared/types/api';

import { useListSummariesQuery } from '../api/summary-api';
import { SummarizeSheet } from './summarize-sheet';
import { SummaryContent } from './summary-content';

interface SummaryTabProps {
  recording: Recording;
}

const ACTIVE_STATUSES: readonly StepStatus[] = ['queued', 'processing'];

/** "Resumen" tab of a recording: handles processing / empty / error states. */
export function SummaryTab({ recording }: SummaryTabProps) {
  const [isSummarizeOpen, setSummarizeOpen] = useState(false);
  const { data: summaries, error, isLoading, refetch } = useListSummariesQuery(recording.id);
  const isSummarizing = ACTIVE_STATUSES.includes(recording.summarization_status);
  const hasTranscript = recording.transcription_status === 'completed';
  const openSummarize = () => setSummarizeOpen(true);

  const renderBody = () => {
    if (isLoading) return <LoadingState />;
    if (summaries && summaries.length > 0) {
      return (
        <SummaryContent summaries={summaries} isRegenerating={isSummarizing} onSummarize={openSummarize} />
      );
    }
    if (isSummarizing) return <LoadingState message={strings.summary.processing} />;
    if (!summaries) {
      return <ErrorState message={error ? getErrorMessage(error) : strings.summary.loadFailed} onRetry={() => void refetch()} />;
    }
    if (recording.summarization_status === 'failed') {
      return (
        <ErrorState
          title={strings.summary.failedTitle}
          message={getPipelineErrorMessage(recording.error)}
          onRetry={openSummarize}
        />
      );
    }
    return (
      <EmptyState
        icon={Sparkles}
        title={strings.summary.emptyTitle}
        message={hasTranscript ? strings.summary.emptyMessage : strings.summary.waitingTranscript}
        actionLabel={hasTranscript ? strings.summary.summarizeWith : undefined}
        onAction={openSummarize}
      />
    );
  };

  return (
    <>
      {renderBody()}
      <SummarizeSheet
        recordingId={recording.id}
        visible={isSummarizeOpen}
        selectedTemplateId={summaries?.[0]?.template_id}
        onClose={() => setSummarizeOpen(false)}
      />
    </>
  );
}
