/**
 * Small Markdown parser covering what the summaries and chat answers use: headings, paragraphs,
 * (nested) lists, block quotes, fenced code, rules and inline bold / italic / code / links.
 * Kept dependency-free on purpose (third-party renderers lag behind new React Native releases).
 */

export type MarkdownBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list_item'; ordered: boolean; marker: string; depth: number; text: string }
  | { type: 'quote'; text: string }
  | { type: 'code'; text: string }
  | { type: 'rule' };

export interface InlineSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  href?: string;
}

const HEADING_PATTERN = /^(#{1,6})\s+(.*)$/;
const RULE_PATTERN = /^\s*([-*_])(\s*\1){2,}\s*$/;
const FENCE_PATTERN = /^\s*```/;
const QUOTE_PATTERN = /^\s*>\s?(.*)$/;
const UNORDERED_ITEM_PATTERN = /^(\s*)[-*+]\s+(.*)$/;
const ORDERED_ITEM_PATTERN = /^(\s*)(\d+)[.)]\s+(.*)$/;
const INDENT_SPACES_PER_LEVEL = 2;
const BULLET = '•';

function indentDepth(indent: string): number {
  const spaces = indent.replace(/\t/g, '  ').length;
  return Math.floor(spaces / INDENT_SPACES_PER_LEVEL);
}

export function parseMarkdown(source: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  let paragraph: string[] = [];
  let codeLines: string[] | null = null;

  const flushParagraph = () => {
    if (paragraph.length > 0) blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
    paragraph = [];
  };

  for (const line of lines) {
    if (codeLines) {
      if (FENCE_PATTERN.test(line)) {
        blocks.push({ type: 'code', text: codeLines.join('\n') });
        codeLines = null;
      } else {
        codeLines.push(line);
      }
      continue;
    }
    if (FENCE_PATTERN.test(line)) {
      flushParagraph();
      codeLines = [];
      continue;
    }
    if (line.trim().length === 0) {
      flushParagraph();
      continue;
    }

    const heading = HEADING_PATTERN.exec(line);
    const unordered = UNORDERED_ITEM_PATTERN.exec(line);
    const ordered = ORDERED_ITEM_PATTERN.exec(line);
    const quote = QUOTE_PATTERN.exec(line);

    if (heading) {
      flushParagraph();
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].trim() });
    } else if (RULE_PATTERN.test(line)) {
      flushParagraph();
      blocks.push({ type: 'rule' });
    } else if (unordered) {
      flushParagraph();
      blocks.push({
        type: 'list_item',
        ordered: false,
        marker: BULLET,
        depth: indentDepth(unordered[1]),
        text: unordered[2],
      });
    } else if (ordered) {
      flushParagraph();
      blocks.push({
        type: 'list_item',
        ordered: true,
        marker: `${ordered[2]}.`,
        depth: indentDepth(ordered[1]),
        text: ordered[3],
      });
    } else if (quote) {
      flushParagraph();
      blocks.push({ type: 'quote', text: quote[1] });
    } else {
      paragraph.push(line.trim());
    }
  }

  // An unterminated fence (common while a chat answer is still streaming) is still code.
  if (codeLines) blocks.push({ type: 'code', text: codeLines.join('\n') });
  flushParagraph();
  return blocks;
}

/** Order matters: code first (its content is literal), then links, bold, italic. */
const INLINE_PATTERN =
  /(`[^`]+`)|(\[[^\]]+\]\([^)\s]+\))|(\*\*(?:[^*]|\*(?!\*))+\*\*|__[^_]+__)|(\*[^*\s][^*]*\*|\b_[^_]+_\b)/;
const LINK_PATTERN = /^\[([^\]]+)\]\(([^)\s]+)\)$/;
const BOLD_DELIMITER_LENGTH = 2;

export function parseInline(text: string, inherited: Omit<InlineSpan, 'text'> = {}): InlineSpan[] {
  const spans: InlineSpan[] = [];
  let rest = text;

  while (rest.length > 0) {
    const match = INLINE_PATTERN.exec(rest);
    if (!match) {
      spans.push({ ...inherited, text: rest });
      break;
    }
    if (match.index > 0) spans.push({ ...inherited, text: rest.slice(0, match.index) });

    const token = match[0];
    if (match[1]) {
      spans.push({ ...inherited, code: true, text: token.slice(1, -1) });
    } else if (match[2]) {
      const link = LINK_PATTERN.exec(token);
      if (link) spans.push(...parseInline(link[1], { ...inherited, href: link[2] }));
    } else if (match[3]) {
      const inner = token.slice(BOLD_DELIMITER_LENGTH, -BOLD_DELIMITER_LENGTH);
      spans.push(...parseInline(inner, { ...inherited, bold: true }));
    } else {
      spans.push(...parseInline(token.slice(1, -1), { ...inherited, italic: true }));
    }
    rest = rest.slice(match.index + token.length);
  }
  return spans;
}
