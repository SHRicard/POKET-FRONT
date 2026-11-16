import { dayKey, formatDayLabel } from '@/shared/lib/format';
import type { Recording } from '@/shared/types/api';

export interface RecordingDaySection {
  key: string;
  title: string;
  data: Recording[];
}

/**
 * Groups recordings (already sorted newest first by the backend) into day sections:
 * "Hoy", "Ayer" or the date.
 */
export function groupRecordingsByDay(recordings: readonly Recording[], now: Date = new Date()): RecordingDaySection[] {
  const sections: RecordingDaySection[] = [];
  const seenIds = new Set<string>();

  for (const recording of recordings) {
    // Pages fetched at different moments can overlap when new recordings arrive in between.
    if (seenIds.has(recording.id)) continue;
    seenIds.add(recording.id);

    const key = dayKey(recording.recorded_at);
    const last = sections[sections.length - 1];
    if (last && last.key === key) {
      last.data.push(recording);
    } else {
      sections.push({ key, title: formatDayLabel(recording.recorded_at, now), data: [recording] });
    }
  }
  return sections;
}
