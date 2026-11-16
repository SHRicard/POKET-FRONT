import { describe, expect, it } from '@jest/globals';

import { parseInline, parseMarkdown } from './markdown';

describe('parseMarkdown', () => {
  it('parses headings, paragraphs, lists, quotes, rules and code', () => {
    const source = [
      '# Title',
      '',
      'First line',
      'same paragraph',
      '',
      '- item one',
      '  - nested item',
      '1. first',
      '> quoted',
      '---',
      '```',
      'const a = 1;',
      '```',
    ].join('\n');

    expect(parseMarkdown(source)).toEqual([
      { type: 'heading', level: 1, text: 'Title' },
      { type: 'paragraph', text: 'First line same paragraph' },
      { type: 'list_item', ordered: false, marker: '•', depth: 0, text: 'item one' },
      { type: 'list_item', ordered: false, marker: '•', depth: 1, text: 'nested item' },
      { type: 'list_item', ordered: true, marker: '1.', depth: 0, text: 'first' },
      { type: 'quote', text: 'quoted' },
      { type: 'rule' },
      { type: 'code', text: 'const a = 1;' },
    ]);
  });

  it('keeps an unterminated code fence (text still streaming)', () => {
    expect(parseMarkdown('```\npartial')).toEqual([{ type: 'code', text: 'partial' }]);
  });

  it('returns no blocks for blank input', () => {
    expect(parseMarkdown('\n\n')).toEqual([]);
  });
});

describe('parseInline', () => {
  it('splits bold, italic, code and links', () => {
    expect(parseInline('a **b** *c* `d` [e](https://x.test)')).toEqual([
      { text: 'a ' },
      { text: 'b', bold: true },
      { text: ' ' },
      { text: 'c', italic: true },
      { text: ' ' },
      { text: 'd', code: true },
      { text: ' ' },
      { text: 'e', href: 'https://x.test' },
    ]);
  });

  it('supports nesting and leaves plain text untouched', () => {
    expect(parseInline('**bold *both* end**')).toEqual([
      { text: 'bold ', bold: true },
      { text: 'both', bold: true, italic: true },
      { text: ' end', bold: true },
    ]);
    expect(parseInline('2 * 3 = 6')).toEqual([{ text: '2 * 3 = 6' }]);
  });
});
