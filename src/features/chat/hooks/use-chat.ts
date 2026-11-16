import { useEffect, useRef, useState } from 'react';

import { api, getErrorMessage } from '@/shared/api';
import { reportError } from '@/shared/lib/report-error';
import { useAppDispatch } from '@/shared/store';
import type { ChatMessage, ChatScope, ChatStreamEvent, Citation } from '@/shared/types/api';

import { CHAT_SESSION_LIST_TAG, chatApi, useCreateChatSessionMutation, useGetChatMessagesQuery } from '../api/chat-api';
import { streamChatMessage } from '../api/stream-chat';

/** The question being answered right now: shown after the stored messages until it is saved. */
export interface PendingExchange {
  question: string;
  answer: string;
  citations: Citation[];
  error: string | null;
}

interface UseChatOptions {
  scope: ChatScope;
  recordingId?: string;
  /** `null` until the first message creates the session. */
  sessionId: string | null;
  onSessionCreated: (sessionId: string) => void;
}

const EMPTY_MESSAGES: ChatMessage[] = [];

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function applyStreamEvent(exchange: PendingExchange, event: ChatStreamEvent): PendingExchange {
  switch (event.type) {
    case 'delta':
      return { ...exchange, answer: exchange.answer + event.text };
    case 'citation':
      return { ...exchange, citations: [...exchange.citations, event.citation] };
    case 'error':
      return { ...exchange, error: getErrorMessage({ status: 0, code: event.code, message: event.message }) };
    case 'done':
      return exchange;
  }
}

/**
 * The backend stores the user message as soon as the stream starts, so a refetch during the
 * stream may already include it. Hide that copy while the same question is shown as pending.
 */
function withoutPendingQuestion(messages: ChatMessage[], pending: PendingExchange | null): ChatMessage[] {
  const last = messages[messages.length - 1];
  const isDuplicate = pending !== null && last?.role === 'user' && last.content === pending.question;
  return isDuplicate ? messages.slice(0, -1) : messages;
}

/** Chat state for one session: stored messages plus the exchange being streamed. */
export function useChat({ scope, recordingId, sessionId, onSessionCreated }: UseChatOptions) {
  const dispatch = useAppDispatch();
  const [createSession] = useCreateChatSessionMutation();
  const messagesQuery = useGetChatMessagesQuery(sessionId ?? '', { skip: sessionId === null });
  const [pending, setPending] = useState<PendingExchange | null>(null);
  const [isStreaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const reloadMessages = (id: string) =>
    dispatch(chatApi.endpoints.getChatMessages.initiate(id, { subscribe: false, forceRefetch: true })).unwrap();

  const send = async (question: string) => {
    if (isStreaming) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);
    setPending({ question, answer: '', citations: [], error: null });
    let streamFailed = false;

    try {
      const activeSessionId =
        sessionId ?? (await createSession({ scope, recording_id: recordingId }).unwrap()).id;
      if (sessionId === null) onSessionCreated(activeSessionId);

      await streamChatMessage({
        sessionId: activeSessionId,
        content: question,
        signal: controller.signal,
        onEvent: (event) => {
          if (event.type === 'error') streamFailed = true;
          setPending((current) => current && applyStreamEvent(current, event));
        },
      });
      if (streamFailed) return;

      await reloadMessages(activeSessionId);
      // The first answer gives the session its title.
      dispatch(api.util.invalidateTags([CHAT_SESSION_LIST_TAG]));
      setPending(null);
    } catch (error) {
      if (isAbortError(error)) {
        // Stopped by the user: keep whatever the backend managed to store.
        if (sessionId) reloadMessages(sessionId).catch((reloadError: unknown) => reportError('chat.reload', reloadError));
        setPending(null);
      } else {
        setPending((current) => current && { ...current, error: getErrorMessage(error) });
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const retry = () => {
    if (pending?.error) void send(pending.question);
  };

  return {
    messages: withoutPendingQuestion(messagesQuery.data ?? EMPTY_MESSAGES, pending),
    isLoadingMessages: messagesQuery.isLoading,
    loadError: messagesQuery.error,
    reload: messagesQuery.refetch,
    pending,
    isStreaming,
    send: (question: string) => void send(question),
    retry,
    stop: () => abortRef.current?.abort(),
    dismissPending: () => setPending(null),
  };
}
