import { Linking, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';

import { parseInline, parseMarkdown, type InlineSpan, type MarkdownBlock } from '@/shared/lib/markdown';
import { reportError } from '@/shared/lib/report-error';
import { Fonts, Radius, Spacing, useTheme, type Theme } from '@/shared/theme';

import { ThemedText } from './themed-text';

interface MarkdownProps {
  content: string;
}

const HEADING_SIZES = [24, 20, 18, 16, 16, 16] as const;
const HEADING_LINE_HEIGHT_RATIO = 1.3;
const LIST_INDENT = Spacing.three;
const QUOTE_BORDER_WIDTH = 3;

function openLink(href: string): void {
  Linking.openURL(href).catch((error: unknown) => reportError('markdown.link', error));
}

interface InlineTextProps {
  text: string;
  theme: Theme;
  /**
   * Applied to every span. Nested texts override the parent's size and weight, so a heading must
   * pass its own style down for it to take effect.
   */
  spanStyle?: StyleProp<TextStyle>;
}

function InlineText({ text, theme, spanStyle }: InlineTextProps) {
  return (
    <>
      {parseInline(text).map((span: InlineSpan, index) => (
        <ThemedText
          // Spans are derived from immutable text, so the index is a stable key.
          key={index}
          type="body"
          onPress={span.href ? () => openLink(span.href as string) : undefined}
          accessibilityRole={span.href ? 'link' : undefined}
          style={[
            spanStyle,
            span.bold && styles.bold,
            span.italic && styles.italic,
            span.code && [styles.inlineCode, { backgroundColor: theme.backgroundSelected }],
            span.href !== undefined && { color: theme.accent },
          ]}>
          {span.text}
        </ThemedText>
      ))}
    </>
  );
}

function Block({ block, theme }: { block: MarkdownBlock; theme: Theme }) {
  switch (block.type) {
    case 'heading': {
      const fontSize = HEADING_SIZES[block.level - 1] ?? HEADING_SIZES[HEADING_SIZES.length - 1];
      const headingText = [styles.headingText, { fontSize, lineHeight: fontSize * HEADING_LINE_HEIGHT_RATIO }];
      return (
        <ThemedText accessibilityRole="header" style={[styles.heading, headingText]}>
          <InlineText text={block.text} theme={theme} spanStyle={headingText} />
        </ThemedText>
      );
    }
    case 'paragraph':
      return (
        <ThemedText type="body" selectable>
          <InlineText text={block.text} theme={theme} />
        </ThemedText>
      );
    case 'list_item':
      return (
        <View style={[styles.listItem, { paddingLeft: block.depth * LIST_INDENT }]}>
          <ThemedText type="body" themeColor="textSecondary" style={styles.marker}>
            {block.marker}
          </ThemedText>
          <ThemedText type="body" selectable style={styles.listText}>
            <InlineText text={block.text} theme={theme} />
          </ThemedText>
        </View>
      );
    case 'quote':
      return (
        <View style={[styles.quote, { borderLeftColor: theme.border }]}>
          <ThemedText type="body" themeColor="textSecondary" selectable>
            <InlineText text={block.text} theme={theme} />
          </ThemedText>
        </View>
      );
    case 'code':
      return (
        <View style={[styles.codeBlock, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="code" selectable>
            {block.text}
          </ThemedText>
        </View>
      );
    case 'rule':
      return <View style={[styles.rule, { backgroundColor: theme.border }]} />;
  }
}

/** Renders Markdown with themed native text (see `shared/lib/markdown` for the supported subset). */
export function Markdown({ content }: MarkdownProps) {
  const theme = useTheme();
  const blocks = parseMarkdown(content);
  return (
    <View style={styles.container}>
      {blocks.map((block, index) => (
        <Block key={index} block={block} theme={theme} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  heading: { marginTop: Spacing.two },
  headingText: { fontWeight: 700 },
  bold: { fontWeight: 700 },
  italic: { fontStyle: 'italic' },
  inlineCode: { fontFamily: Fonts.mono, fontSize: 14 },
  listItem: { flexDirection: 'row', gap: Spacing.two },
  marker: { minWidth: Spacing.three, textAlign: 'right' },
  // `flexShrink` (not `flex: 1`): inside a content-sized container (e.g. a chat bubble) `flex: 1`
  // has no free space to grow into and collapses the text to zero width, leaving only the bullet.
  listText: { flexShrink: 1 },
  quote: { borderLeftWidth: QUOTE_BORDER_WIDTH, paddingLeft: Spacing.three },
  codeBlock: { borderRadius: Radius.small, padding: Spacing.three },
  rule: { height: StyleSheet.hairlineWidth, marginVertical: Spacing.two },
});
