import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { DEFAULT_COMMAND_TIMEOUT_MS } from '../constants';
import { DeviceProtocolError } from '../errors';
import type { DecodedLine } from './codec';
import { POCKET_DIALECT } from './dialect';
import { ExchangeQueue } from './exchange-queue';
import type { LineTransport } from './line-transport';

class FakeTransport implements LineTransport {
  readonly sent: string[] = [];
  sendError: Error | null = null;
  private listener: ((line: string) => void) | null = null;

  async open(): Promise<void> {}
  async close(): Promise<void> {}

  async send(line: string): Promise<void> {
    if (this.sendError) throw this.sendError;
    this.sent.push(line);
  }

  onLine(cb: (line: string) => void): () => void {
    this.listener = cb;
    return () => {
      this.listener = null;
    };
  }

  emit(line: string): void {
    this.listener?.(line);
  }
}

function setup(onUnsolicited?: (line: DecodedLine) => void) {
  const transport = new FakeTransport();
  const queue = new ExchangeQueue(transport, POCKET_DIALECT, { onUnsolicited });
  queue.attach();
  return { transport, queue };
}

const raws = (lines: DecodedLine[]) => lines.map((line) => line.raw);

describe('ExchangeQueue', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('resolves with the first frame matching the command', async () => {
    const { transport, queue } = setup();
    const answer = queue.exchange({ line: 'APP&BAT', responses: ['BAT'] });
    transport.emit('MCU&BAT&82&0');
    expect(raws(await answer)).toEqual(['MCU&BAT&82&0']);
    expect(transport.sent).toEqual(['APP&BAT']);
  });

  it('sends one command at a time, in FIFO order', async () => {
    const { transport, queue } = setup();
    const first = queue.exchange({ line: 'APP&BAT', responses: ['BAT'] });
    const second = queue.exchange({ line: 'APP&FW', responses: ['FW'] });
    const third = queue.exchange({ line: 'APP&MAC', responses: ['MAC'] });

    expect(transport.sent).toEqual(['APP&BAT']);
    transport.emit('MCU&BAT&50');
    await first;
    expect(transport.sent).toEqual(['APP&BAT', 'APP&FW']);
    transport.emit('MCU&FW&1.8.5');
    await second;
    expect(transport.sent).toEqual(['APP&BAT', 'APP&FW', 'APP&MAC']);
    transport.emit('MCU&MAC&AA:BB');
    expect(raws(await third)).toEqual(['MCU&MAC&AA:BB']);
  });

  it('rejects with a typed timeout error after the default 5 s and moves on', async () => {
    jest.useFakeTimers();
    const { transport, queue } = setup();
    const slow = queue.exchange({ line: 'APP&BAT', responses: ['BAT'] });
    const next = queue.exchange({ line: 'APP&FW', responses: ['FW'] });
    const slowOutcome = expect(slow).rejects.toMatchObject({
      name: 'DeviceProtocolError',
      code: 'timeout',
      command: 'APP&BAT',
    });

    jest.advanceTimersByTime(DEFAULT_COMMAND_TIMEOUT_MS - 1);
    expect(transport.sent).toEqual(['APP&BAT']);
    jest.advanceTimersByTime(1);
    await slowOutcome;

    expect(transport.sent).toEqual(['APP&BAT', 'APP&FW']);
    transport.emit('MCU&FW&2.0');
    expect(raws(await next)).toEqual(['MCU&FW&2.0']);
  });

  it('honours a per-command timeout', async () => {
    jest.useFakeTimers();
    const { queue } = setup();
    const outcome = expect(
      queue.exchange({ line: 'APP&WSCAN', responses: ['WSCAN'], timeoutMs: 100 }),
    ).rejects.toMatchObject({ code: 'timeout' });
    jest.advanceTimersByTime(100);
    await outcome;
  });

  it('rejects with device_error on an &ERR frame', async () => {
    const { transport, queue } = setup();
    const answer = queue.exchange({ line: 'APP&D&2026-11-14/x.mp3', responses: ['D'] });
    transport.emit('MCU&D&ERR');
    await expect(answer).rejects.toBeInstanceOf(DeviceProtocolError);
    await expect(answer).rejects.toMatchObject({ code: 'device_error', response: 'MCU&D&ERR' });
  });

  it('rejects on MCU&UNKNOWN and MCU&TIMEOUT', async () => {
    const { transport, queue } = setup();
    const unknown = queue.exchange({ line: 'APP&NOPE', responses: ['NOPE'] });
    transport.emit('MCU&UNKNOWN');
    await expect(unknown).rejects.toMatchObject({ code: 'unknown_command' });

    const timedOut = queue.exchange({ line: 'APP&WIFIJ&', responses: ['WIFIJ'] });
    transport.emit('MCU&TIMEOUT');
    await expect(timedOut).rejects.toMatchObject({ code: 'device_timeout' });
  });

  it('ignores &PENDING frames and waits for the final answer', async () => {
    jest.useFakeTimers();
    const { transport, queue } = setup();
    const answer = queue.exchange({ line: 'APP&WIFIJ&', responses: ['WIFIJ'], timeoutMs: 1000 });
    jest.advanceTimersByTime(900);
    transport.emit('MCU&WIFIJ&PENDING');
    jest.advanceTimersByTime(900); // PENDING restarted the timeout
    transport.emit('MCU&WIFIJ&1');
    expect(raws(await answer)).toEqual(['MCU&WIFIJ&1']);
  });

  it('accumulates multi-line lists until END', async () => {
    const { transport, queue } = setup();
    const list = queue.exchange({ line: 'APP&LIST&2026-11-14', responses: ['LIST'], multiLine: true });
    transport.emit('MCU&LIST&a.mp3:10,b.mp3:20');
    transport.emit('MCU&LIST&c.mp3:30');
    transport.emit('MCU&LIST&END');
    expect(raws(await list)).toEqual([
      'MCU&LIST&a.mp3:10,b.mp3:20',
      'MCU&LIST&c.mp3:30',
      'MCU&LIST&END',
    ]);
  });

  it('finishes a multi-line answer on a terminator frame', async () => {
    const { transport, queue } = setup();
    const dirs = queue.exchange({
      line: 'APP&LIST_DIRS',
      responses: ['DIRS'],
      terminators: ['DIRS_SUM'],
      multiLine: true,
    });
    transport.emit('MCU&DIRS&2026-11-14');
    transport.emit('MCU&DIRS&2026-11-15');
    transport.emit('MCU&DIRS_SUM&2');
    expect(raws(await dirs)).toHaveLength(3);
  });

  it('completes an unterminated list after the idle window', async () => {
    jest.useFakeTimers();
    const { transport, queue } = setup();
    const list = queue.exchange({
      line: 'APP&LIST&x',
      responses: ['LIST'],
      multiLine: true,
      idleCompleteMs: 200,
    });
    transport.emit('MCU&LIST&a.mp3:10');
    jest.advanceTimersByTime(200);
    expect(raws(await list)).toEqual(['MCU&LIST&a.mp3:10']);
  });

  it('routes frames that do not answer the command in flight to onUnsolicited', async () => {
    const unsolicited: string[] = [];
    const { transport, queue } = setup((line) => unsolicited.push(line.raw));
    transport.emit('MCU&STE&1');
    const answer = queue.exchange({ line: 'APP&BAT', responses: ['BAT'] });
    transport.emit('MCU&REC&CALL');
    transport.emit('not a frame');
    transport.emit('MCU&BAT&10');
    await answer;
    expect(unsolicited).toEqual(['MCU&STE&1', 'MCU&REC&CALL']);
  });

  it('rejects when the transport cannot send', async () => {
    const { transport, queue } = setup();
    transport.sendError = new Error('GATT write failed');
    await expect(queue.exchange({ line: 'APP&BAT', responses: ['BAT'] })).rejects.toMatchObject({
      code: 'transport_closed',
      message: expect.stringContaining('GATT write failed'),
    });
  });

  it('rejects immediately when not attached and fails pending commands on detach', async () => {
    const transport = new FakeTransport();
    const queue = new ExchangeQueue(transport, POCKET_DIALECT);
    await expect(queue.exchange({ line: 'APP&BAT', responses: ['BAT'] })).rejects.toMatchObject({
      code: 'not_connected',
    });

    queue.attach();
    const inFlight = queue.exchange({ line: 'APP&BAT', responses: ['BAT'] });
    const queued = queue.exchange({ line: 'APP&FW', responses: ['FW'] });
    queue.detach(new Error('link lost'));
    await expect(inFlight).rejects.toMatchObject({ code: 'transport_closed' });
    await expect(queued).rejects.toMatchObject({ code: 'transport_closed' });
  });
});
