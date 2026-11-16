import type { MindNode } from '@/shared/types/api';

import {
  CANVAS_PADDING,
  LABEL_MAX_CHARS_PER_LINE,
  LABEL_MAX_LINES,
  LEVEL_GAP,
  NODE_HEIGHT,
  NODE_WIDTH,
  SIBLING_GAP,
} from '../constants';

export interface LaidOutNode {
  /** Path from the root (`"0"`, `"0.2"`, `"0.2.1"`): unique and stable for a given tree. */
  id: string;
  lines: string[];
  depth: number;
  /** Top-left corner. */
  x: number;
  y: number;
}

export interface LaidOutLink {
  id: string;
  from: LaidOutNode;
  to: LaidOutNode;
}

export interface MindMapLayout {
  nodes: LaidOutNode[];
  links: LaidOutLink[];
  width: number;
  height: number;
}

const ELLIPSIS = '…';

/** Greedy word wrap limited to `LABEL_MAX_LINES`; the overflow is cut with an ellipsis. */
export function wrapLabel(
  label: string,
  maxChars: number = LABEL_MAX_CHARS_PER_LINE,
  maxLines: number = LABEL_MAX_LINES,
): string[] {
  const words = label.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars || current.length === 0) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  const visible = lines.slice(0, maxLines).map((line) =>
    line.length > maxChars ? `${line.slice(0, maxChars - 1)}${ELLIPSIS}` : line,
  );
  if (lines.length > maxLines) {
    const last = visible[maxLines - 1];
    visible[maxLines - 1] = `${last.slice(0, Math.max(0, maxChars - 1)).trimEnd()}${ELLIPSIS}`;
  }
  return visible.length > 0 ? visible : [''];
}

/**
 * Horizontal tree layout: the depth decides the column; leaves are stacked top to bottom and
 * every parent is centered on its children. Linear in the number of nodes.
 */
export function layoutMindMap(root: MindNode): MindMapLayout {
  const nodes: LaidOutNode[] = [];
  const links: LaidOutLink[] = [];
  let nextLeafY = CANVAS_PADDING;
  let maxDepth = 0;

  const place = (node: MindNode, depth: number, id: string): LaidOutNode => {
    maxDepth = Math.max(maxDepth, depth);
    const placed: LaidOutNode = {
      id,
      lines: wrapLabel(node.label),
      depth,
      x: CANVAS_PADDING + depth * (NODE_WIDTH + LEVEL_GAP),
      y: 0,
    };
    nodes.push(placed);

    const children = node.children.map((child, index) => place(child, depth + 1, `${id}.${index}`));
    if (children.length === 0) {
      placed.y = nextLeafY;
      nextLeafY += NODE_HEIGHT + SIBLING_GAP;
    } else {
      placed.y = (children[0].y + children[children.length - 1].y) / 2;
      children.forEach((child) => links.push({ id: `${id}->${child.id}`, from: placed, to: child }));
    }
    return placed;
  };

  place(root, 0, '0');

  return {
    nodes,
    links,
    width: CANVAS_PADDING * 2 + (maxDepth + 1) * NODE_WIDTH + maxDepth * LEVEL_GAP,
    height: nextLeafY - SIBLING_GAP + CANVAS_PADDING,
  };
}

/** Cubic Bézier from the right edge of the parent to the left edge of the child. */
export function linkPath({ from, to }: LaidOutLink): string {
  const startX = from.x + NODE_WIDTH;
  const startY = from.y + NODE_HEIGHT / 2;
  const endX = to.x;
  const endY = to.y + NODE_HEIGHT / 2;
  const controlX = (startX + endX) / 2;
  return `M ${startX} ${startY} C ${controlX} ${startY}, ${controlX} ${endY}, ${endX} ${endY}`;
}
