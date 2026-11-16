import { LINE_FLUSH_IDLE_MS } from '../constants';
import { concatBytes, utf8Decode, utf8Encode } from '../encoding';

export interface LineAssemblerOptions {
  /** Start of every device frame including the separator (e.g. `MCU&`). */
  frameHead: string;
  /** Line terminator of the dialect; `''` when the firmware sends bare frames. */
  terminator: string;
  /** Largest payload one notification can carry (negotiated MTU minus the ATT header). */
  maxChunkBytes: () => number;
  onLine: (line: string) => void;
  flushIdleMs?: number;
}

const NEWLINE = '\n';
const TRAILING_CARRIAGE_RETURN = /\r$/;

function indexOfSequence(haystack: Uint8Array, needle: Uint8Array): number {
  outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
    for (let k = 0; k < needle.length; k++) {
      if (haystack[i + k] !== needle[k]) continue outer;
    }
    return i;
  }
  return -1;
}

function startsWith(bytes: Uint8Array, prefix: Uint8Array): boolean {
  return bytes.length >= prefix.length && prefix.every((value, index) => bytes[index] === value);
}

/**
 * Rebuilds complete protocol lines from BLE notifications, which may split one answer across
 * several packets (or, with a terminator, pack several answers into one).
 *
 * - With a terminator (or any `\n` in the stream) lines are cut at the delimiter.
 * - Without one, a packet shorter than the MTU payload ends the line; a packet that fills the
 *   MTU is held until the continuation arrives, a new frame head shows up, or a short idle
 *   period passes.
 *
 * Works on bytes so a multi-byte UTF-8 character split between packets is decoded correctly.
 */
export class LineAssembler {
  private buffer: Uint8Array = new Uint8Array(0);
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly head: Uint8Array;
  private readonly delimiter: Uint8Array;
  private readonly hasExplicitTerminator: boolean;

  constructor(private readonly options: LineAssemblerOptions) {
    this.head = utf8Encode(options.frameHead);
    this.hasExplicitTerminator = options.terminator !== '';
    this.delimiter = utf8Encode(options.terminator || NEWLINE);
  }

  push(chunk: Uint8Array): void {
    this.cancelFlush();
    if (this.buffer.length > 0 && startsWith(chunk, this.head)) this.flush();
    this.buffer = concatBytes([this.buffer, chunk]);
    this.emitDelimitedLines();
    if (this.buffer.length === 0 || this.hasExplicitTerminator) return;
    if (chunk.length < this.options.maxChunkBytes()) this.flush();
    else this.scheduleFlush();
  }

  /** Drops any partial data (call on disconnect). */
  reset(): void {
    this.cancelFlush();
    this.buffer = new Uint8Array(0);
  }

  private emitDelimitedLines(): void {
    let cut = indexOfSequence(this.buffer, this.delimiter);
    while (cut >= 0) {
      this.emit(this.buffer.slice(0, cut));
      this.buffer = this.buffer.slice(cut + this.delimiter.length);
      cut = indexOfSequence(this.buffer, this.delimiter);
    }
  }

  private flush(): void {
    this.cancelFlush();
    const pending = this.buffer;
    this.buffer = new Uint8Array(0);
    this.emit(pending);
  }

  private scheduleFlush(): void {
    this.flushTimer = setTimeout(() => this.flush(), this.options.flushIdleMs ?? LINE_FLUSH_IDLE_MS);
  }

  private cancelFlush(): void {
    if (this.flushTimer) clearTimeout(this.flushTimer);
    this.flushTimer = null;
  }

  private emit(bytes: Uint8Array): void {
    const line = utf8Decode(bytes).replace(TRAILING_CARRIAGE_RETURN, '');
    if (line !== '') this.options.onLine(line);
  }
}
