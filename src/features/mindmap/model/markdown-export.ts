import type { MindNode } from '@/shared/types/api';

import { MARKDOWN_INDENT } from '../constants';

/** Exports the tree as a nested Markdown list (`- root`, `  - branch`, `    - leaf`). */
export function mindMapToMarkdown(root: MindNode): string {
  const lines: string[] = [];
  const visit = (node: MindNode, depth: number) => {
    lines.push(`${MARKDOWN_INDENT.repeat(depth)}- ${node.label}`);
    node.children.forEach((child) => visit(child, depth + 1));
  };
  visit(root, 0);
  return lines.join('\n');
}
