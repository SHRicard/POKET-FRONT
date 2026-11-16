import { strings } from '@/shared/strings';
import type { Summary } from '@/shared/types/api';

/** Markdown document used when copying or sharing a summary. */
export function summaryToMarkdown(summary: Summary): string {
  const parts = [`# ${summary.title}`];
  if (summary.key_points.length > 0) {
    const points = summary.key_points.map((point) => `- ${point}`).join('\n');
    parts.push(`## ${strings.summary.keyPoints}\n${points}`);
  }
  parts.push(summary.markdown.trim());
  return parts.join('\n\n');
}
