import { BYTES_PER_MB } from '@/shared/lib/constants';
import { getLanguage, strings } from '@/shared/strings';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MB_PER_GB = 1024;
const BYTES_PER_KB = 1024;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** `75` → `1:15`, `3725` → `1:02:05`. */
export function formatClock(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const hours = Math.floor(safe / SECONDS_PER_HOUR);
  const minutes = Math.floor((safe % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = safe % SECONDS_PER_MINUTE;
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

/** Duration of a recording; unknown durations are never estimated. */
export function formatDuration(durationSec: number | null | undefined): string {
  if (durationSec === null || durationSec === undefined || durationSec <= 0) {
    return strings.common.unknownValue;
  }
  return formatClock(durationSec);
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(getLanguage(), { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(getLanguage(), { day: 'numeric', month: 'long', year: 'numeric' });
}

/** "martes, 24 nov": a short day label for agendas. */
export function formatWeekdayDate(date: Date): string {
  return date.toLocaleDateString(getLanguage(), { weekday: 'long', day: 'numeric', month: 'short' });
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} · ${formatTime(iso)}`;
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** `YYYY-MM-DD` for the local day of `date`. */
export function toDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Stable key for the local calendar day of a timestamp (`2026-11-14`). */
export function dayKey(iso: string): string {
  return toDateInputValue(new Date(iso));
}

/** "Hoy", "Ayer" or the full date. */
export function formatDayLabel(iso: string, now: Date = new Date()): string {
  const diffDays = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / MS_PER_DAY);
  if (diffDays === 0) return strings.common.today;
  if (diffDays === 1) return strings.common.yesterday;
  return new Date(iso).toLocaleDateString(getLanguage(), { weekday: 'long', day: 'numeric', month: 'long' });
}

export function formatBytes(bytes: number): string {
  const megabytes = bytes / BYTES_PER_MB;
  if (megabytes >= MB_PER_GB) return `${(megabytes / MB_PER_GB).toFixed(1)} GB`;
  if (megabytes >= 1) return `${megabytes.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / BYTES_PER_KB))} KB`;
}

export function formatPercent(fraction: number): string {
  return `${Math.round(Math.min(1, Math.max(0, fraction)) * 100)} %`;
}

const DATE_INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DUE_DATE_HOUR = 9;

/** Parses `YYYY-MM-DD` into a Date at 09:00 local time, or `null` when it is not a real date. */
export function parseDateInput(value: string): Date | null {
  const match = DATE_INPUT_PATTERN.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, DUE_DATE_HOUR);
  const isRealDate =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return isRealDate ? date : null;
}
