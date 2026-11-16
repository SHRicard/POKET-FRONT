/**
 * Recording file names used by the devices [observed]: `YYYYMMDDhhmmss` or `PH` + `YYMMDDhhmmss`,
 * always in UTC, with an optional `.mp3` / `.wav` / `.opus` extension (the Pocket lists them bare).
 */
const RECORDING_FILENAME_PATTERN = /^(PH\d{12}|\d{14})(?:\.(mp3|wav|opus))?$/;

const SHORT_YEAR_PREFIX = 'PH';
/** Two-digit years in `PH` names belong to this century. */
const SHORT_YEAR_CENTURY = '20';
const TIMESTAMP_PARTS = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/;

const MIME_BY_EXTENSION: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  opus: 'audio/ogg',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  flac: 'audio/flac',
};
export const FALLBACK_AUDIO_MIME = 'application/octet-stream';

function toUtcDate(digits: string): Date | null {
  const parts = TIMESTAMP_PARTS.exec(digits);
  if (!parts) return null;
  const [year, month, day, hour, minute, second] = parts.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  const isRealDate =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hour &&
    date.getUTCMinutes() === minute &&
    date.getUTCSeconds() === second;
  return isRealDate ? date : null;
}

/**
 * Extracts the recording start time (ISO-8601, UTC) from a device file name.
 * Returns `null` when the name does not follow the device convention or encodes an invalid date.
 */
export function parseRecordedAt(fileName: string): string | null {
  const match = RECORDING_FILENAME_PATTERN.exec(fileName);
  if (!match) return null;
  const stamp = match[1];
  const digits = stamp.startsWith(SHORT_YEAR_PREFIX)
    ? `${SHORT_YEAR_CENTURY}${stamp.slice(SHORT_YEAR_PREFIX.length)}`
    : stamp;
  return toUtcDate(digits)?.toISOString() ?? null;
}

function fileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot < 0 ? '' : fileName.slice(dot + 1).toLowerCase();
}

export function mimeFromFileName(fileName: string): string {
  return MIME_BY_EXTENSION[fileExtension(fileName)] ?? FALLBACK_AUDIO_MIME;
}

/** MIME type of a container detected from the file contents (`mp3` -> `audio/mpeg`). */
export function mimeFromContainer(container: string): string {
  return MIME_BY_EXTENSION[container] ?? FALLBACK_AUDIO_MIME;
}
