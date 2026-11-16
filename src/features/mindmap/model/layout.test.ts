import { describe, expect, it } from '@jest/globals';

import type { MindNode } from '@/shared/types/api';

import { LEVEL_GAP, NODE_HEIGHT, NODE_WIDTH, SIBLING_GAP } from '../constants';
import { layoutMindMap, wrapLabel } from './layout';
import { mindMapToMarkdown } from './markdown-export';

const node = (label: string, children: MindNode[] = []): MindNode => ({ label, children });

const TREE = node('Weekly sync', [
  node('Decisions', [node('Ship on the 22nd'), node('Freeze scope')]),
  node('Risks', [node('QA capacity')]),
  node('Next steps'),
]);

describe('layoutMindMap', () => {
  const layout = layoutMindMap(TREE);
  const byLabel = (label: string) => {
    const found = layout.nodes.find((candidate) => candidate.lines.join(' ') === label);
    if (!found) throw new Error(`Node not found: ${label}`);
    return found;
  };

  it('places every node once, with one link per parent-child pair', () => {
    expect(layout.nodes).toHaveLength(7);
    expect(layout.links).toHaveLength(6);
    expect(new Set(layout.nodes.map((placed) => placed.id)).size).toBe(7);
  });

  it('puts each depth in its own column', () => {
    const columnWidth = NODE_WIDTH + LEVEL_GAP;
    expect(byLabel('Decisions').x - byLabel('Weekly sync').x).toBe(columnWidth);
    expect(byLabel('Freeze scope').x - byLabel('Decisions').x).toBe(columnWidth);
  });

  it('stacks leaves without overlap and centers parents on their children', () => {
    const first = byLabel('Ship on the 22nd');
    const second = byLabel('Freeze scope');
    expect(second.y - first.y).toBe(NODE_HEIGHT + SIBLING_GAP);
    expect(byLabel('Decisions').y).toBe((first.y + second.y) / 2);
    expect(byLabel('Weekly sync').y).toBe((byLabel('Decisions').y + byLabel('Next steps').y) / 2);
  });

  it('reports a canvas that contains every node', () => {
    for (const placed of layout.nodes) {
      expect(placed.x + NODE_WIDTH).toBeLessThanOrEqual(layout.width);
      expect(placed.y + NODE_HEIGHT).toBeLessThanOrEqual(layout.height);
    }
  });

  it('lays out a single-node tree', () => {
    const single = layoutMindMap(node('Only'));
    expect(single.nodes).toHaveLength(1);
    expect(single.links).toHaveLength(0);
  });
});

describe('wrapLabel', () => {
  it('keeps short labels on one line', () => {
    expect(wrapLabel('Decisions', 22, 2)).toEqual(['Decisions']);
  });

  it('wraps on word boundaries', () => {
    expect(wrapLabel('Ship the release on Friday', 12, 3)).toEqual(['Ship the', 'release on', 'Friday']);
  });

  it('cuts overflowing text with an ellipsis', () => {
    const lines = wrapLabel('one two three four five six seven eight', 10, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1].endsWith('…')).toBe(true);
    lines.forEach((line) => expect(line.length).toBeLessThanOrEqual(10));
  });
});

describe('mindMapToMarkdown', () => {
  it('exports a nested list', () => {
    expect(mindMapToMarkdown(TREE)).toBe(
      [
        '- Weekly sync',
        '  - Decisions',
        '    - Ship on the 22nd',
        '    - Freeze scope',
        '  - Risks',
        '    - QA capacity',
        '  - Next steps',
      ].join('\n'),
    );
  });
});
