import { History, SquarePen } from '@/shared/icons';
import { useState } from 'react';

import { strings } from '@/shared/strings';
import { IconButton, Screen, ScreenHeader, SpotlightIds, SpotlightTarget } from '@/shared/ui';

import { useListChatSessionsQuery } from '../api/chat-api';
import { ChatPanel } from '../components/chat-panel';
import { SessionsSheet } from '../components/sessions-sheet';

const GLOBAL_SESSIONS_FILTER = { scope: 'global' } as const;

/** "Preguntar" tab: global chat over the whole library, with a history of conversations. */
export function AskScreen() {
  const { data: sessions = [] } = useListChatSessionsQuery(GLOBAL_SESSIONS_FILTER);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isHistoryOpen, setHistoryOpen] = useState(false);
  // Bumped only when the user switches conversation: remounting the panel resets its state.
  // (Creating the session on the first message must NOT remount it: that would abort the stream.)
  const [panelKey, setPanelKey] = useState(0);

  const openSession = (nextSessionId: string | null) => {
    setSessionId(nextSessionId);
    setPanelKey((current) => current + 1);
  };

  return (
    <Screen>
      <ScreenHeader
        title={strings.tabs.ask}
        eyebrow={strings.chat.assistantTagline}
        actions={
          <>
            <SpotlightTarget id={SpotlightIds.askHistory}>
              <IconButton
                icon={History}
                filled
                accessibilityLabel={strings.chat.sessions}
                onPress={() => setHistoryOpen(true)}
              />
            </SpotlightTarget>
            <IconButton
              icon={SquarePen}
              filled
              accessibilityLabel={strings.chat.newSession}
              disabled={sessionId === null}
              onPress={() => openSession(null)}
            />
          </>
        }
      />
      <ChatPanel key={panelKey} scope="global" sessionId={sessionId} onSessionCreated={setSessionId} />
      <SessionsSheet
        visible={isHistoryOpen}
        sessions={sessions}
        activeSessionId={sessionId}
        onSelect={openSession}
        onDeleted={(deletedId) => {
          if (deletedId === sessionId) openSession(null);
        }}
        onClose={() => setHistoryOpen(false)}
      />
    </Screen>
  );
}

