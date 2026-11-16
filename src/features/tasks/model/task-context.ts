import { formatClock } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import type { ActionItem } from '@/shared/types/api';

/** Speaker as shown to the user: diarization labels ("SPEAKER_0") become "Hablante 1". */
function speakerLabel(mentionedBy: string): string {
  return strings.transcript.speakerFallback(mentionedBy);
}

/** "Lo dijo Hablante 1 · min 03:21", "Lo dijo Ana", "Mencionada en el min 03:21" or null. */
export function describeMention(item: Pick<ActionItem, 'mentioned_by' | 'source_start_sec'>): string | null {
  const time = item.source_start_sec === undefined ? undefined : formatClock(item.source_start_sec);
  const name = item.mentioned_by ? speakerLabel(item.mentioned_by) : undefined;
  if (name && time) return strings.tasks.saidByAt(name, time);
  if (name) return strings.tasks.saidBy(name);
  if (time) return strings.tasks.mentionedAt(time);
  return null;
}

/** A task detected before the backend stored who said it and when. */
export function lacksContext(item: ActionItem): boolean {
  return (
    item.origin === 'summary' &&
    item.mentioned_by === undefined &&
    item.source_start_sec === undefined &&
    item.source_quote === undefined
  );
}
