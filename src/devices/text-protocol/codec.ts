import type { TextDialect } from './dialect';

/** A device frame (`MCU&TAG&arg1&arg2`) split into its parts. */
export interface DecodedLine {
  /** The frame as received, without line terminators. */
  raw: string;
  /** First token after the device prefix (`BAT`, `LIST`, `UNKNOWN`...). */
  tag: string;
  /** Tokens after the tag. A trailing separator does not produce an empty argument. */
  args: string[];
  /** `&ERR` frame (e.g. `MCU&D&ERR`, `MCU&UPL&ERR&BUSY`). */
  isError: boolean;
  /** `&PENDING` frame: the final answer arrives later. */
  isPending: boolean;
  /** `&END` frame: closes a multi-line answer. */
  isEnd: boolean;
  /** `MCU&UNKNOWN`: the firmware does not know the command. */
  isUnknownCommand: boolean;
  /** `MCU&TIMEOUT`: the device gave up on the command. */
  isDeviceTimeout: boolean;
}

const LINE_BREAKS = /[\r\n]+$/;

function stripTerminator(dialect: TextDialect, line: string): string {
  const withoutBreaks = line.replace(LINE_BREAKS, '');
  if (dialect.terminator && withoutBreaks.endsWith(dialect.terminator)) {
    return withoutBreaks.slice(0, -dialect.terminator.length);
  }
  return withoutBreaks;
}

/** Builds `APP&CMD[&arg1[&arg2...]]` (without the line terminator). */
export function encodeCommand(
  dialect: TextDialect,
  request: string,
  args: readonly string[] = [],
): string {
  return [dialect.appPrefix, request, ...args].join(dialect.separator);
}

/** Text actually written to the transport for `line`. */
export function withTerminator(dialect: TextDialect, line: string): string {
  return `${line}${dialect.terminator}`;
}

/** Parses a device frame. Returns `null` when the text is not a frame of this dialect. */
export function decodeLine(dialect: TextDialect, rawLine: string): DecodedLine | null {
  const raw = stripTerminator(dialect, rawLine).trim();
  const head = `${dialect.devicePrefix}${dialect.separator}`;
  if (!raw.startsWith(head)) return null;

  const tokens = raw.slice(head.length).split(dialect.separator);
  if (tokens.length > 1 && tokens[tokens.length - 1] === '') tokens.pop();
  const [tag, ...args] = tokens;
  if (!tag) return null;

  const { tokens: words } = dialect;
  return {
    raw,
    tag,
    args,
    isError: args.includes(words.error),
    isPending: args.includes(words.pending),
    isEnd: args.includes(words.end),
    isUnknownCommand: tag === words.unknown,
    isDeviceTimeout: tag === words.timeout,
  };
}

/**
 * Token-prefix match of a frame against a pattern written without the device prefix
 * (`LIST`, `REC&ERR`, `FILE&NULL`).
 */
export function matchesPattern(dialect: TextDialect, line: DecodedLine, pattern: string): boolean {
  const expected = pattern.split(dialect.separator);
  const actual = [line.tag, ...line.args];
  return expected.every((token, index) => actual[index] === token);
}

export function matchesAnyPattern(
  dialect: TextDialect,
  line: DecodedLine,
  patterns: readonly string[] = [],
): boolean {
  return patterns.some((pattern) => matchesPattern(dialect, line, pattern));
}
