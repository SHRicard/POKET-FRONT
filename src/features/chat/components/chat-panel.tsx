import { useRouter } from 'expo-router';
import { ChevronRight, Sparkles } from '@/shared/icons';
import { useRef } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/shared/api';
import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import {
  Button,
  ErrorState,
  KeyboardInsetView,
  LoadingState,
  SpotlightIds,
  SpotlightTarget,
  ThemedText,
} from '@/shared/ui';
import type { ChatMessage, ChatScope, Citation } from '@/shared/types/api';

import { useGetChatSuggestionsQuery } from '../api/chat-api';
import { useChat, type PendingExchange } from '../hooks/use-chat';
import { AssistantAvatar } from './assistant-avatar';
import { ChatComposer } from './chat-composer';
import { MessageBubble } from './message-bubble';

interface ChatPanelProps {
  scope: ChatScope;
  recordingId?: string;
  sessionId: string | null;
  onSessionCreated: (sessionId: string) => void;
}

interface PendingBubblesProps {
  pending: PendingExchange;
  onOpenCitation: (citation: Citation) => void;
  onRetry: () => void;
  onDismiss: () => void;
}

function PendingBubbles({ pending, onOpenCitation, onRetry, onDismiss }: PendingBubblesProps) {
  const theme = useTheme();
  return (
    <View style={styles.pending}>
      <MessageBubble role="user" content={pending.question} onOpenCitation={onOpenCitation} />
      {pending.error ? (
        <View style={[styles.error, { backgroundColor: theme.dangerSoft }]}>
          <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
            {pending.error}
          </ThemedText>
          <View style={styles.errorActions}>
            <Button label={strings.common.retry} variant="secondary" compact onPress={onRetry} />
            <Button label={strings.common.close} variant="ghost" compact onPress={onDismiss} />
          </View>
        </View>
      ) : (
        <MessageBubble
          role="assistant"
          content={pending.answer}
          citations={pending.citations}
          onOpenCitation={onOpenCitation}
        />
      )}
    </View>
  );
}

interface ChatIntroProps {
  title: string;
  message: string;
  suggestions: readonly string[];
  onPick: (suggestion: string) => void;
}

const PRESSED_OPACITY = 0.7;

/** Empty conversation: assistant badge, explanation and tappable suggested questions. */
function ChatIntro({ title, message, suggestions, onPick }: ChatIntroProps) {
  const theme = useTheme();
  return (
    <View style={styles.intro}>
      <View style={styles.introHeader}>
        <AssistantAvatar large />
        <ThemedText type="heading" style={styles.centered}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
          {message}
        </ThemedText>
      </View>
      {suggestions.length > 0 && (
        <View style={styles.suggestions}>
          <ThemedText type="caption" themeColor="textSecondary">
            {strings.chat.suggestionsTitle}
          </ThemedText>
          {suggestions.map((suggestion) => (
            <Pressable
              key={suggestion}
              accessibilityRole="button"
              accessibilityLabel={suggestion}
              onPress={() => onPick(suggestion)}
              style={({ pressed }) => [
                styles.suggestion,
                { borderColor: theme.border, opacity: pressed ? PRESSED_OPACITY : 1 },
              ]}>
              <Sparkles color={theme.accent} size={IconSize.small} />
              <ThemedText type="small" style={styles.suggestionText}>
                {suggestion}
              </ThemedText>
              <ChevronRight color={theme.textSecondary} size={IconSize.small} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

/** Conversation view shared by the global "Preguntar" tab and the recording-scoped chat. */
export function ChatPanel({ scope, recordingId, sessionId, onSessionCreated }: ChatPanelProps) {
  const router = useRouter();
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const chat = useChat({ scope, recordingId, sessionId, onSessionCreated });
  const { data: suggestions = [] } = useGetChatSuggestionsQuery(recordingId);
  const isEmpty = chat.messages.length === 0 && chat.pending === null;

  const openCitation = (citation: Citation) => {
    const params =
      citation.start_time === undefined
        ? { id: citation.recording_id }
        : { id: citation.recording_id, t: String(citation.start_time) };
    router.push({ pathname: '/recording/[id]', params });
  };

  const renderEmpty = () => {
    if (chat.isLoadingMessages) return <LoadingState />;
    if (chat.loadError) {
      return <ErrorState message={getErrorMessage(chat.loadError)} onRetry={() => void chat.reload()} />;
    }
    return (
      <ChatIntro
        title={scope === 'global' ? strings.chat.emptyGlobalTitle : strings.chat.emptyRecordingTitle}
        message={scope === 'global' ? strings.chat.emptyGlobalMessage : strings.chat.emptyRecordingMessage}
        suggestions={suggestions}
        onPick={chat.send}
      />
    );
  };

  return (
    <KeyboardInsetView>
      <FlatList
        ref={listRef}
        data={chat.messages}
        keyExtractor={(message) => message.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={isEmpty ? styles.emptyContent : styles.content}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        // The keyboard shrinks the list: keep the latest message in view.
        onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => (
          <MessageBubble
            role={item.role}
            content={item.content}
            citations={item.citations}
            onOpenCitation={openCitation}
          />
        )}
        ListEmptyComponent={chat.pending ? undefined : renderEmpty()}
        ListFooterComponent={
          chat.pending ? (
            <PendingBubbles
              pending={chat.pending}
              onOpenCitation={openCitation}
              onRetry={chat.retry}
              onDismiss={chat.dismissPending}
            />
          ) : undefined
        }
      />
      <SpotlightTarget id={SpotlightIds.askComposer}>
        <ChatComposer isStreaming={chat.isStreaming} onSend={chat.send} onStop={chat.stop} />
      </SpotlightTarget>
    </KeyboardInsetView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.four },
  emptyContent: { flexGrow: 1, padding: Spacing.three },
  intro: { flex: 1, justifyContent: 'center', gap: Spacing.five },
  introHeader: { alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three },
  centered: { textAlign: 'center' },
  suggestions: { gap: Spacing.two },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: StyleSheet.hairlineWidth,
  },
  suggestionText: { flex: 1 },
  pending: { gap: Spacing.four, marginTop: Spacing.four },
  error: { gap: Spacing.two, padding: Spacing.three, borderRadius: Radius.medium },
  errorActions: { flexDirection: 'row', gap: Spacing.two },
});
