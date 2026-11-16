/**
 * Incremental Server-Sent Events parser (https://html.spec.whatwg.org/multipage/server-sent-events.html).
 *
 * Network chunks can end anywhere: in the middle of a line, between `event:` and `data:`, or
 * even between the `\r` and the `\n` of a line ending. The parser therefore buffers the
 * unfinished tail and only emits a message when its terminating blank line has arrived.
 * It is a pure function of its input (no I/O), so it can be unit-tested by feeding it the same
 * stream split at every possible position.
 */

export interface SseMessage {
  /** Value of the `event:` field (`"message"` when absent). */
  event: string;
  /** `data:` lines joined with `\n`. */
  data: string;
}

export interface SseParser {
  /** Feeds decoded text; emits every message completed by this chunk. */
  push(chunk: string): void;
  /** Call when the stream ends: emits a last message that was not followed by a blank line. */
  flush(): void;
}

const DEFAULT_EVENT = 'message';
const LINE_ENDING_PATTERN = /\r\n|\n|\r/;
const FIELD_SEPARATOR = ':';

export function createSseParser(onMessage: (message: SseMessage) => void): SseParser {
  let buffer = '';
  let eventName = '';
  let dataLines: string[] = [];
  let hasFields = false;

  const dispatch = () => {
    if (hasFields) onMessage({ event: eventName || DEFAULT_EVENT, data: dataLines.join('\n') });
    eventName = '';
    dataLines = [];
    hasFields = false;
  };

  const handleLine = (line: string) => {
    if (line === '') {
      dispatch();
      return;
    }
    // Lines starting with a colon are comments (often used as keep-alives).
    if (line.startsWith(FIELD_SEPARATOR)) return;

    const separatorIndex = line.indexOf(FIELD_SEPARATOR);
    const field = separatorIndex === -1 ? line : line.slice(0, separatorIndex);
    const rawValue = separatorIndex === -1 ? '' : line.slice(separatorIndex + 1);
    const value = rawValue.startsWith(' ') ? rawValue.slice(1) : rawValue;

    if (field === 'event') {
      eventName = value;
      hasFields = true;
    } else if (field === 'data') {
      dataLines.push(value);
      hasFields = true;
    }
    // Other fields (`id`, `retry`) are not used by this API.
  };

  return {
    push(chunk) {
      buffer += chunk;
      for (;;) {
        const match = LINE_ENDING_PATTERN.exec(buffer);
        if (!match) return;
        // A lone "\r" at the very end may be the first half of a "\r\n" split across chunks.
        const isDanglingCarriageReturn = match[0] === '\r' && match.index === buffer.length - 1;
        if (isDanglingCarriageReturn) return;
        handleLine(buffer.slice(0, match.index));
        buffer = buffer.slice(match.index + match[0].length);
      }
    },
    flush() {
      const tail = buffer.endsWith('\r') ? buffer.slice(0, -1) : buffer;
      buffer = '';
      if (tail !== '') handleLine(tail);
      dispatch();
    },
  };
}
