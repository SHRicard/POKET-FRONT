import { strings } from '@/shared/strings';
import type { TranscriptSegment } from '@/shared/types/api';

const DIACRITICS_PATTERN = /[̀-ͯ]/g;

/** Lower-cases and strips accents so "reunion" matches "Reunión". */
function normalizeForSearch(text: string): string {
  return text.normalize('NFD').replace(DIACRITICS_PATTERN, '').toLowerCase();
}

export function filterSegments(segments: readonly TranscriptSegment[], query: string): TranscriptSegment[] {
  const needle = normalizeForSearch(query.trim());
  if (needle.length === 0) return [...segments];
  return segments.filter((segment) => normalizeForSearch(segment.text).includes(needle));
}

/** Id of the segment being spoken at `timeSec` (the last one that has already started). */
export function findActiveSegmentId(segments: readonly TranscriptSegment[], timeSec: number): string | null {
  let activeId: string | null = null;
  for (const segment of segments) {
    if (segment.start_time > timeSec) break;
    activeId = segment.id;
  }
  return activeId;
}

/** Stable color index per speaker, in order of first appearance. */
export function buildSpeakerIndex(segments: readonly TranscriptSegment[]): Map<string, number> {
  const indexByLabel = new Map<string, number>();
  for (const segment of segments) {
    if (!indexByLabel.has(segment.speaker_label)) {
      indexByLabel.set(segment.speaker_label, indexByLabel.size);
    }
  }
  return indexByLabel;
}

export function speakerDisplayName(segment: Pick<TranscriptSegment, 'speaker_label' | 'speaker_name'>): string {
  return segment.speaker_name?.trim() || strings.transcript.speakerFallback(segment.speaker_label);
}
