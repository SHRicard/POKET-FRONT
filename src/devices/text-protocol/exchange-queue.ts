import { DEFAULT_COMMAND_TIMEOUT_MS } from '../constants';
import { DeviceProtocolError } from '../errors';
import { decodeLine, matchesAnyPattern, withTerminator, type DecodedLine } from './codec';
import type { TextDialect } from './dialect';
import type { LineTransport } from './line-transport';

export interface ExchangeRequest {
  /** Full command line, without terminator (e.g. `APP&LIST&2026-11-14`). */
  line: string;
  /** Frames accepted as the answer (see `CommandSpec.responses`). */
  responses: readonly string[];
  /** Collect frames until a terminator / `END` frame instead of resolving on the first one. */
  multiLine?: boolean;
  /** Extra frames that close a multi-line answer. */
  terminators?: readonly string[];
  timeoutMs?: number;
  /** Multi-line only: resolve after this much silence once at least one frame arrived. */
  idleCompleteMs?: number;
}

export interface ExchangeQueueOptions {
  defaultTimeoutMs?: number;
  /** Receives every frame that is not the answer to the command in flight. */
  onUnsolicited?: (line: DecodedLine) => void;
}

interface Job {
  request: ExchangeRequest;
  lines: DecodedLine[];
  resolve: (lines: DecodedLine[]) => void;
  reject: (error: Error) => void;
}

type Timer = ReturnType<typeof setTimeout>;

/**
 * Serialises commands over a `LineTransport`: one command in flight at a time (FIFO), with a
 * per-command timeout. `PENDING` frames are ignored, multi-line answers are accumulated until
 * `END`, and `ERR` / `UNKNOWN` / `TIMEOUT` frames reject with a `DeviceProtocolError`.
 */
export class ExchangeQueue {
  private readonly waiting: Job[] = [];
  private active: Job | null = null;
  private timeoutTimer: Timer | null = null;
  private idleTimer: Timer | null = null;
  private unsubscribe: (() => void) | null = null;
  private readonly defaultTimeoutMs: number;

  constructor(
    private readonly transport: LineTransport,
    private readonly dialect: TextDialect,
    private readonly options: ExchangeQueueOptions = {},
  ) {
    this.defaultTimeoutMs = options.defaultTimeoutMs ?? DEFAULT_COMMAND_TIMEOUT_MS;
  }

  get isAttached(): boolean {
    return this.unsubscribe !== null;
  }

  /** Starts listening to the transport. Must be called after the transport is open. */
  attach(): void {
    if (this.unsubscribe) return;
    this.unsubscribe = this.transport.onLine((line) => this.handleLine(line));
  }

  /** Stops listening and rejects the command in flight and every queued one. */
  detach(reason?: Error): void {
    if (!this.unsubscribe) return;
    this.unsubscribe();
    this.unsubscribe = null;
    const error = (job: Job) =>
      new DeviceProtocolError(
        'transport_closed',
        `Connection closed before "${job.request.line}" was answered${reason ? `: ${reason.message}` : ''}`,
        { command: job.request.line },
      );
    const pending = this.active ? [this.active, ...this.waiting] : [...this.waiting];
    this.waiting.length = 0;
    this.active = null;
    this.clearTimers();
    for (const job of pending) job.reject(error(job));
  }

  exchange(request: ExchangeRequest): Promise<DecodedLine[]> {
    if (!this.isAttached) {
      return Promise.reject(
        new DeviceProtocolError('not_connected', `Device not connected: cannot send "${request.line}"`, {
          command: request.line,
        }),
      );
    }
    return new Promise<DecodedLine[]>((resolve, reject) => {
      this.waiting.push({ request, lines: [], resolve, reject });
      this.pump();
    });
  }

  /** Restarts the timeout of the command in flight (e.g. while binary data keeps arriving). */
  keepAlive(): void {
    if (this.active) this.restartTimeout(this.active);
  }

  private pump(): void {
    if (this.active) return;
    const job = this.waiting.shift();
    if (!job) return;
    this.active = job;
    this.restartTimeout(job);
    this.transport.send(withTerminator(this.dialect, job.request.line)).catch((cause: unknown) => {
      const detail = cause instanceof Error ? cause.message : String(cause);
      this.fail(
        job,
        new DeviceProtocolError('transport_closed', `Could not send "${job.request.line}": ${detail}`, {
          command: job.request.line,
        }),
      );
    });
  }

  private handleLine(rawLine: string): void {
    const line = decodeLine(this.dialect, rawLine);
    if (!line) return; // not a frame of this dialect (noise / partial data)
    const job = this.active;
    if (!job) {
      this.options.onUnsolicited?.(line);
      return;
    }
    if (line.isUnknownCommand || line.isDeviceTimeout) {
      this.fail(job, this.deviceRejection(job, line));
      return;
    }
    const isTerminator = matchesAnyPattern(this.dialect, line, job.request.terminators);
    if (!isTerminator && !matchesAnyPattern(this.dialect, line, job.request.responses)) {
      this.options.onUnsolicited?.(line);
      return;
    }
    this.handleAnswerFrame(job, line, isTerminator);
  }

  private handleAnswerFrame(job: Job, line: DecodedLine, isTerminator: boolean): void {
    if (line.isError) {
      this.fail(job, this.deviceRejection(job, line));
      return;
    }
    if (line.isPending) {
      this.restartTimeout(job);
      return;
    }
    job.lines.push(line);
    if (!job.request.multiLine || isTerminator || line.isEnd) {
      this.succeed(job);
      return;
    }
    this.restartTimeout(job);
    this.restartIdleCompletion(job);
  }

  private deviceRejection(job: Job, line: DecodedLine): DeviceProtocolError {
    const details = { command: job.request.line, response: line.raw };
    if (line.isUnknownCommand) {
      return new DeviceProtocolError(
        'unknown_command',
        `The device does not support "${job.request.line}"`,
        details,
      );
    }
    if (line.isDeviceTimeout) {
      return new DeviceProtocolError(
        'device_timeout',
        `The device timed out while handling "${job.request.line}"`,
        details,
      );
    }
    return new DeviceProtocolError(
      'device_error',
      `The device rejected "${job.request.line}" with "${line.raw}"`,
      details,
    );
  }

  private restartTimeout(job: Job): void {
    if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
    const timeoutMs = job.request.timeoutMs ?? this.defaultTimeoutMs;
    this.timeoutTimer = setTimeout(() => {
      this.fail(
        job,
        new DeviceProtocolError(
          'timeout',
          `No answer to "${job.request.line}" after ${timeoutMs} ms`,
          { command: job.request.line },
        ),
      );
    }, timeoutMs);
  }

  private restartIdleCompletion(job: Job): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    const idleMs = job.request.idleCompleteMs ?? 0;
    if (idleMs <= 0) return;
    this.idleTimer = setTimeout(() => this.succeed(job), idleMs);
  }

  private clearTimers(): void {
    if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.timeoutTimer = null;
    this.idleTimer = null;
  }

  private succeed(job: Job): void {
    if (!this.release(job)) return;
    job.resolve(job.lines);
    this.pump();
  }

  private fail(job: Job, error: Error): void {
    if (!this.release(job)) return;
    job.reject(error);
    this.pump();
  }

  /** Frees the "in flight" slot. Returns false when `job` is no longer the active one. */
  private release(job: Job): boolean {
    if (this.active !== job) return false;
    this.active = null;
    this.clearTimers();
    return true;
  }
}
