import { useState } from 'react';

import { getErrorMessage } from '@/shared/api';
import { ErrorState, LoadingState } from '@/shared/ui';

import { useListChatSessionsQuery } from '../api/chat-api';
import { ChatPanel } from './chat-panel';

interface RecordingChatProps {
  recordingId: string;
}

/** "Preguntar" tab of a recording: continues its latest session or starts one on first message. */
export function RecordingChat({ recordingId }: RecordingChatProps) {
  const { data: sessions, error, isLoading, refetch } = useListChatSessionsQuery({
    scope: 'recording',
    recording_id: recordingId,
  });
  const [createdSessionId, setCreatedSessionId] = useState<string | null>(null);

  if (isLoading) return <LoadingState />;
  if (!sessions) {
    return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  return (
    <ChatPanel
      scope="recording"
      recordingId={recordingId}
      sessionId={createdSessionId ?? sessions[0]?.id ?? null}
      onSessionCreated={setCreatedSessionId}
    />
  );
}
