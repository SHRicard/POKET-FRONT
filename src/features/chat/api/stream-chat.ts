import { apiErrorFromResponse } from '@/shared/api';
import { authorizedFetch } from '@/shared/api/authorized-fetch';
import type { ChatStreamEvent } from '@/shared/types/api';

import { createSseParser } from '../model/sse';
import { toChatStreamEvent } from '../model/stream-events';

interface StreamChatOptions {
  sessionId: string;
  content: string;
  onEvent: (event: ChatStreamEvent) => void;
  signal?: AbortSignal;
}

async function readErrorBody(response: { json: () => Promise<unknown> }): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    // Non-JSON error body: the HTTP status alone describes the failure.
    return null;
  }
}

/**
 * Sends a chat message and streams the answer (SSE over POST).
 * Uses `expo/fetch`, whose response body is a real `ReadableStream` on native.
 * Resolves when the stream ends; rejects on HTTP or network errors.
 */
export async function streamChatMessage({ sessionId, content, onEvent, signal }: StreamChatOptions): Promise<void> {
  const response = await authorizedFetch(`/chat/sessions/${sessionId}/messages/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify({ content }),
    signal,
  });

  if (!response.ok) throw apiErrorFromResponse(response.status, await readErrorBody(response));
  if (!response.body) throw apiErrorFromResponse(response.status, null);

  const parser = createSseParser((message) => {
    const event = toChatStreamEvent(message);
    if (event) onEvent(event);
  });
  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    // `stream: true` keeps multi-byte characters split across chunks intact.
    parser.push(decoder.decode(value, { stream: true }));
  }
  parser.push(decoder.decode());
  parser.flush();
}
