import { strings } from '@/shared/strings';
import type { ChatStreamEvent, Citation } from '@/shared/types/api';

import type { SseMessage } from './sse';

const UNKNOWN_STREAM_ERROR = 'stream_error';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseJson(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    // Malformed payloads are treated like unknown events (ignored by the caller).
    return null;
  }
}

function toCitation(payload: Record<string, unknown>): Citation | null {
  if (typeof payload.recording_id !== 'string') return null;
  return {
    recording_id: payload.recording_id,
    recording_title: typeof payload.recording_title === 'string' ? payload.recording_title : '',
    start_time: typeof payload.start_time === 'number' ? payload.start_time : undefined,
    quote: typeof payload.quote === 'string' ? payload.quote : '',
  };
}

/** Maps a raw SSE message of the chat stream to a typed event; `null` for anything unknown. */
export function toChatStreamEvent(message: SseMessage): ChatStreamEvent | null {
  const payload = parseJson(message.data);
  if (!isRecord(payload)) return null;

  switch (message.event) {
    case 'delta':
      return typeof payload.text === 'string' ? { type: 'delta', text: payload.text } : null;
    case 'citation': {
      const citation = toCitation(payload);
      return citation ? { type: 'citation', citation } : null;
    }
    case 'done':
      return typeof payload.message_id === 'string'
        ? { type: 'done', message_id: payload.message_id }
        : null;
    case 'error':
      return {
        type: 'error',
        code: typeof payload.code === 'string' ? payload.code : UNKNOWN_STREAM_ERROR,
        message: typeof payload.message === 'string' ? payload.message : strings.chat.streamFailed,
      };
    default:
      return null;
  }
}
