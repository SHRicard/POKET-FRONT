import { LIST_IDLE_COMPLETE_MS, LONG_COMMAND_TIMEOUT_MS } from '../constants';
import type { RecState } from '../types';

/**
 * A `TextDialect` describes one flavour of the `APP&CMD&args` / `MCU&CMD&values` text protocol.
 * It is plain serialisable data (no functions) so a generic BLE profile can be edited in Settings
 * and persisted as JSON without rebuilding the app.
 *
 * Everything the documentation marks as [estimated] (argument formats, field order, list layout)
 * lives here and NOT in the adapter, so it can be corrected once real traffic is captured.
 */

export type CommandKey =
  | 'battery'
  | 'firmware'
  | 'mac'
  | 'setTime'
  | 'space'
  | 'recordState'
  | 'recordStart'
  | 'recordStop'
  | 'pause'
  | 'resume'
  | 'listDirs'
  | 'listFiles'
  | 'delete'
  | 'syncFile'
  | 'download'
  | 'sessionKey'
  | 'powerOff';

export interface CommandSpec {
  /** Command name written after the app prefix, e.g. `LIST_DIRS`. */
  request: string;
  /**
   * Frames accepted as the answer, written without the device prefix and using this dialect's
   * separator. They match by token prefix: `REC&ERR` matches `MCU&REC&ERR` but not `MCU&REC&CALL`.
   */
  responses: string[];
  /** The answer spans several frames; collect them until a terminator / `END` frame. */
  multiLine?: boolean;
  /** Extra frames (same syntax as `responses`) that finish a multi-line answer. */
  terminators?: string[];
  /** Overrides the default per-command timeout. */
  timeoutMs?: number;
}

interface DialectTokens {
  ok: string;
  error: string;
  pending: string;
  end: string;
  /** Tag of the frame sent for an unsupported command (`MCU&UNKNOWN`). */
  unknown: string;
  /** Tag of the frame sent when the device itself timed out (`MCU&TIMEOUT`). */
  timeout: string;
}

type SpaceField = 'free' | 'total' | 'used';
/** Meaning of each argument of a one-file-per-frame listing (`MCU&F&<folder>&<name>&<seconds>`). */
export type FileFrameField = 'folder' | 'name' | 'sizeBytes' | 'durationSec' | 'ignore';

interface DialectFormats {
  /** Pattern for `setTime`, in UTC. Tokens: YYYY, YY, MM, DD, hh, mm, ss. [estimated] */
  time: string;
  /** Order of the values in the storage answer. [estimated] */
  spaceFields: SpaceField[];
  /** Size in bytes of one unit reported by the storage answer. [estimated] */
  spaceUnitBytes: number;
  /** Maps the record-state code to a state. [estimated meaning] */
  recStateCodes: Record<string, RecState>;
  /** Value of the optional second battery field that means "charging". [estimated] */
  chargingValue: string;
  /** Separator between folders inside one `DIRS` frame. [estimated] */
  folderListSeparator: string;
  /** Separator between files inside one `LIST` frame. [estimated] */
  fileListSeparator: string;
  /** Separator between file name and size (`name:size`). [estimated] */
  fileFieldSeparator: string;
  /** Separator between folder and file name in command arguments. [estimated] */
  pathSeparator: string;
  /**
   * When set, every answer frame of `listFiles` describes ONE file and its arguments follow this
   * layout. When unset, files come as `name:size` items separated by `fileListSeparator`.
   */
  fileFrameFields?: FileFrameField[];
}

export interface TextDialect {
  appPrefix: string;
  devicePrefix: string;
  separator: string;
  /** Appended to every outgoing line (`''` when the firmware expects one frame per write). */
  terminator: string;
  tokens: DialectTokens;
  commands: Record<CommandKey, CommandSpec>;
  formats: DialectFormats;
  /**
   * Fallback for firmwares that do not close lists with `END`: after this much silence a
   * multi-line answer with at least one frame is considered complete. `0` disables it.
   */
  listIdleCompleteMs: number;
}

export const POCKET_DIALECT: TextDialect = {
  appPrefix: 'APP',
  devicePrefix: 'MCU',
  separator: '&',
  terminator: '',
  tokens: {
    ok: 'OK',
    error: 'ERR',
    pending: 'PENDING',
    end: 'END',
    unknown: 'UNKNOWN',
    timeout: 'TIMEOUT',
  },
  commands: {
    battery: { request: 'BAT', responses: ['BAT'] },
    firmware: { request: 'FW', responses: ['FW'] },
    mac: { request: 'MAC', responses: ['MAC'] },
    setTime: { request: 'T', responses: ['T'] },
    space: { request: 'SPACE', responses: ['SPA'] },
    recordState: { request: 'STE', responses: ['STE'] },
    recordStart: { request: 'STA', responses: ['STA', 'REC&ERR'] },
    recordStop: { request: 'STO', responses: ['STO'] },
    pause: { request: 'PAU', responses: ['PAU'] },
    resume: { request: 'RESU', responses: ['RESU'] },
    listDirs: {
      request: 'LIST_DIRS',
      responses: ['DIRS'],
      multiLine: true,
      terminators: ['DIRS_SUM'],
      timeoutMs: LONG_COMMAND_TIMEOUT_MS,
    },
    listFiles: {
      request: 'LIST',
      responses: ['LIST'],
      multiLine: true,
      terminators: ['FILE&NULL'],
      timeoutMs: LONG_COMMAND_TIMEOUT_MS,
    },
    delete: { request: 'D', responses: ['D'] },
    syncFile: {
      request: 'SYNC',
      responses: ['SYNC'],
      multiLine: true,
      timeoutMs: LONG_COMMAND_TIMEOUT_MS,
    },
    /** `APP&U&<folder>&<file>` -> `MCU&U&<size>`, then the bytes on the binary channel [observed]. */
    download: { request: 'U', responses: ['U'], timeoutMs: LONG_COMMAND_TIMEOUT_MS },
    /** `APP&SK&<key>` -> `MCU&SK&OK`: required before any other command [observed]. */
    sessionKey: { request: 'SK', responses: ['SK'] },
    powerOff: { request: 'SHUT', responses: ['SHUT', 'OFF'] },
  },
  formats: {
    time: 'YYYYMMDDhhmmss',
    spaceFields: ['free', 'total'],
    spaceUnitBytes: 1,
    recStateCodes: { '0': 'idle', '1': 'recording', '2': 'paused' },
    chargingValue: '1',
    folderListSeparator: ',',
    fileListSeparator: ',',
    fileFieldSeparator: ':',
    pathSeparator: '/',
  },
  listIdleCompleteMs: LIST_IDLE_COMPLETE_MS,
};

export interface TextDialectOverrides {
  appPrefix?: string;
  devicePrefix?: string;
  separator?: string;
  terminator?: string;
  tokens?: Partial<DialectTokens>;
  commands?: Partial<Record<CommandKey, Partial<CommandSpec>>>;
  formats?: Partial<DialectFormats>;
  listIdleCompleteMs?: number;
}

function mergeCommands(
  base: Record<CommandKey, CommandSpec>,
  overrides: TextDialectOverrides['commands'] = {},
): Record<CommandKey, CommandSpec> {
  const merged = { ...base };
  for (const key of Object.keys(overrides) as CommandKey[]) {
    merged[key] = { ...base[key], ...overrides[key] };
  }
  return merged;
}

/** Builds a dialect from the Pocket defaults (or `base`) plus the given overrides. */
export function createDialect(
  overrides: TextDialectOverrides = {},
  base: TextDialect = POCKET_DIALECT,
): TextDialect {
  const dialect: TextDialect = {
    appPrefix: overrides.appPrefix ?? base.appPrefix,
    devicePrefix: overrides.devicePrefix ?? base.devicePrefix,
    separator: overrides.separator ?? base.separator,
    terminator: overrides.terminator ?? base.terminator,
    tokens: { ...base.tokens, ...overrides.tokens },
    commands: mergeCommands(base.commands, overrides.commands),
    formats: { ...base.formats, ...overrides.formats },
    listIdleCompleteMs: overrides.listIdleCompleteMs ?? base.listIdleCompleteMs,
  };
  assertValidDialect(dialect);
  return dialect;
}

export function assertValidDialect(dialect: TextDialect): void {
  if (!dialect.appPrefix || !dialect.devicePrefix) {
    throw new Error('TextDialect: appPrefix and devicePrefix must not be empty');
  }
  if (!dialect.separator) throw new Error('TextDialect: separator must not be empty');
  for (const [key, spec] of Object.entries(dialect.commands)) {
    if (!spec.request) throw new Error(`TextDialect: command "${key}" has an empty request name`);
    if (spec.responses.length === 0) {
      throw new Error(`TextDialect: command "${key}" must accept at least one response`);
    }
  }
}

const TIME_TOKEN_PATTERN = /YYYY|YY|MM|DD|hh|mm|ss/g;
const TWO_DIGITS = 2;
const CENTURY = 100;

function pad2(value: number): string {
  return String(value).padStart(TWO_DIGITS, '0');
}

/** Formats `date` (UTC) following a dialect time pattern such as `YYYYMMDDhhmmss`. */
export function formatDeviceTime(date: Date, pattern: string): string {
  const parts: Record<string, string> = {
    YYYY: String(date.getUTCFullYear()),
    YY: pad2(date.getUTCFullYear() % CENTURY),
    MM: pad2(date.getUTCMonth() + 1),
    DD: pad2(date.getUTCDate()),
    hh: pad2(date.getUTCHours()),
    mm: pad2(date.getUTCMinutes()),
    ss: pad2(date.getUTCSeconds()),
  };
  return pattern.replace(TIME_TOKEN_PATTERN, (token) => parts[token]);
}
