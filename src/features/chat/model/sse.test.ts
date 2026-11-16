import { describe, expect, it } from '@jest/globals';

import { createSseParser, type SseMessage } from './sse';
import { toChatStreamEvent } from './stream-events';

const STREAM = [
  'event: delta',
  'data: {"text":"It was decided "}',
  '',
  ': keep-alive comment',
  'event: citation',
  'data: {"recording_id":"r1","recording_title":"Weekly sync","start_time":312.4,"quote":"día 22 – sí"}',
  '',
  'event: done',
  'data: {"message_id":"m9"}',
  '',
  '',
].join('\n');

const EXPECTED: SseMessage[] = [
  { event: 'delta', data: '{"text":"It was decided "}' },
  {
    event: 'citation',
    data: '{"recording_id":"r1","recording_title":"Weekly sync","start_time":312.4,"quote":"día 22 – sí"}',
  },
  { event: 'done', data: '{"message_id":"m9"}' },
];

function parseInChunks(chunks: string[]): SseMessage[] {
  const messages: SseMessage[] = [];
  const parser = createSseParser((message) => messages.push(message));
  chunks.forEach((chunk) => parser.push(chunk));
  parser.flush();
  return messages;
}

describe('createSseParser', () => {
  it('parses a complete stream delivered in one chunk', () => {
    expect(parseInChunks([STREAM])).toEqual(EXPECTED);
  });

  it('gives the same result wherever the stream is split in two', () => {
    for (let index = 0; index <= STREAM.length; index += 1) {
      expect(parseInChunks([STREAM.slice(0, index), STREAM.slice(index)])).toEqual(EXPECTED);
    }
  });

  it('gives the same result when delivered one character at a time', () => {
    expect(parseInChunks(STREAM.split(''))).toEqual(EXPECTED);
  });

  it('accepts CRLF line endings, even split between the CR and the LF', () => {
    const crlf = STREAM.replace(/\n/g, '\r\n');
    for (let index = 0; index <= crlf.length; index += 1) {
      expect(parseInChunks([crlf.slice(0, index), crlf.slice(index)])).toEqual(EXPECTED);
    }
  });

  it('joins multi-line data and defaults the event name', () => {
    expect(parseInChunks(['data: first\ndata: second\n\n'])).toEqual([
      { event: 'message', data: 'first\nsecond' },
    ]);
  });

  it('emits a trailing message that was not terminated by a blank line on flush', () => {
    expect(parseInChunks(['event: done\ndata: {"message_id":"m1"}'])).toEqual([
      { event: 'done', data: '{"message_id":"m1"}' },
    ]);
  });

  it('does not emit anything for comments and blank lines only', () => {
    expect(parseInChunks([': ping\n\n\n'])).toEqual([]);
  });
});

describe('toChatStreamEvent', () => {
  it('maps the events of the API contract', () => {
    expect(EXPECTED.map(toChatStreamEvent)).toEqual([
      { type: 'delta', text: 'It was decided ' },
      {
        type: 'citation',
        citation: {
          recording_id: 'r1',
          recording_title: 'Weekly sync',
          start_time: 312.4,
          quote: 'día 22 – sí',
        },
      },
      { type: 'done', message_id: 'm9' },
    ]);
  });

  it('maps error events and ignores unknown or malformed ones', () => {
    expect(toChatStreamEvent({ event: 'error', data: '{"code":"llm_failed","message":"boom"}' })).toEqual({
      type: 'error',
      code: 'llm_failed',
      message: 'boom',
    });
    expect(toChatStreamEvent({ event: 'tool_call_start', data: '{"name":"search"}' })).toBeNull();
    expect(toChatStreamEvent({ event: 'delta', data: 'not json' })).toBeNull();
  });
});
