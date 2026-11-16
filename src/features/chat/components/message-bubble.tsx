import { Copy, Quote } from '@/shared/icons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { notify } from '@/shared/lib/confirm';
import { formatClock } from '@/shared/lib/format';
import { reportError } from '@/shared/lib/report-error';
import { copyText } from '@/shared/lib/share';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { Chip, IconButton, Markdown, ThemedText } from '@/shared/ui';
import type { Citation } from '@/shared/types/api';

import { AssistantAvatar } from './assistant-avatar';
import { TypingIndicator } from './typing-indicator';

interface MessageBubbleProps {
  role: 'user' | 'assistant';
  content: string;
  citations?: readonly Citation[];
  onOpenCitation: (citation: Citation) => void;
}

const USER_MAX_WIDTH = '82%';
const ACTION_BUTTON_SIZE = 32;

function citationLabel(citation: Citation): string {
  const title = citation.recording_title || strings.recordings.untitled;
  return citation.start_time === undefined ? title : `${title} · ${formatClock(citation.start_time)}`;
}

async function copyMessage(content: string): Promise<void> {
  try {
    await copyText(content);
    notify(strings.common.copied);
  } catch (error) {
    reportError('chat.copy', error);
    notify(strings.errors.actionFailed);
  }
}

function SenderLabel({ label }: { label: string }) {
  return (
    <ThemedText type="caption" themeColor="textSecondary">
      {label}
    </ThemedText>
  );
}

function UserMessage({ content }: { content: string }) {
  const theme = useTheme();
  return (
    <View style={styles.userColumn}>
      <SenderLabel label={strings.chat.userLabel} />
      <View style={[styles.userBubble, { backgroundColor: theme.accent }]}>
        <ThemedText type="body" style={{ color: theme.onAccent }} selectable>
          {content}
        </ThemedText>
      </View>
    </View>
  );
}

interface AssistantMessageProps {
  content: string;
  citations: readonly Citation[];
  onOpenCitation: (citation: Citation) => void;
}

function AssistantMessage({ content, citations, onOpenCitation }: AssistantMessageProps) {
  const theme = useTheme();
  const hasContent = content.length > 0;

  return (
    <View style={styles.assistantRow}>
      <AssistantAvatar />
      <View style={styles.assistantColumn}>
        <SenderLabel label={strings.chat.assistantLabel} />
        <View style={[styles.assistantBubble, { backgroundColor: theme.backgroundElement }]}>
          {hasContent ? <Markdown content={content} /> : <TypingIndicator />}
        </View>

        {citations.length > 0 && (
          <View style={styles.citations}>
            <ThemedText type="caption" themeColor="textSecondary">
              {strings.chat.sources}
            </ThemedText>
            <View style={styles.citationChips}>
              {citations.map((citation, index) => (
                <Chip
                  key={`${citation.recording_id}-${index}`}
                  label={citationLabel(citation)}
                  icon={Quote}
                  tone="accent"
                  accessibilityLabel={strings.chat.openCitation(citationLabel(citation))}
                  onPress={() => onOpenCitation(citation)}
                />
              ))}
            </View>
          </View>
        )}

        {hasContent && (
          <IconButton
            icon={Copy}
            size={IconSize.small}
            color="textSecondary"
            accessibilityLabel={strings.chat.copyMessage}
            onPress={() => void copyMessage(content)}
            style={styles.action}
          />
        )}
      </View>
    </View>
  );
}

/** One chat message: user questions on the right, assistant answers on the left with sources. */
function MessageBubbleComponent({ role, content, citations = [], onOpenCitation }: MessageBubbleProps) {
  return role === 'user' ? (
    <UserMessage content={content} />
  ) : (
    <AssistantMessage content={content} citations={citations} onOpenCitation={onOpenCitation} />
  );
}

export const MessageBubble = memo(MessageBubbleComponent);

const styles = StyleSheet.create({
  userColumn: { alignSelf: 'flex-end', alignItems: 'flex-end', maxWidth: USER_MAX_WIDTH, gap: Spacing.one },
  userBubble: {
    borderRadius: Radius.large,
    borderBottomRightRadius: Radius.small / 2,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
  },
  assistantRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  assistantColumn: { flex: 1, alignItems: 'flex-start', gap: Spacing.one },
  assistantBubble: {
    maxWidth: '100%',
    borderRadius: Radius.large,
    borderTopLeftRadius: Radius.small / 2,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
  },
  citations: { gap: Spacing.one, marginTop: Spacing.one },
  citationChips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  action: { width: ACTION_BUTTON_SIZE, height: ACTION_BUTTON_SIZE, marginTop: -Spacing.one },
});
