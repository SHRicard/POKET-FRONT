import { Trash2 } from '@/shared/icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/shared/api';
import { confirm, notify } from '@/shared/lib/confirm';
import { formatDateTime } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { IconButton, Sheet, ThemedText } from '@/shared/ui';
import type { ChatSession } from '@/shared/types/api';

import { useDeleteChatSessionMutation } from '../api/chat-api';

interface SessionsSheetProps {
  visible: boolean;
  sessions: readonly ChatSession[];
  activeSessionId: string | null;
  onSelect: (sessionId: string) => void;
  onDeleted: (sessionId: string) => void;
  onClose: () => void;
}

/** History of global conversations: open one or delete it. */
export function SessionsSheet({ visible, sessions, activeSessionId, onSelect, onDeleted, onClose }: SessionsSheetProps) {
  const theme = useTheme();
  const [deleteSession] = useDeleteChatSessionMutation();

  const remove = async (session: ChatSession) => {
    const accepted = await confirm({
      title: strings.chat.deleteSessionConfirm,
      confirmLabel: strings.common.delete,
      destructive: true,
    });
    if (!accepted) return;
    const result = await deleteSession(session.id);
    if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
    else onDeleted(session.id);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={strings.chat.sessions}>
      {sessions.length === 0 && (
        <ThemedText type="small" themeColor="textSecondary">
          {strings.chat.noSessions}
        </ThemedText>
      )}
      {sessions.map((session) => {
        const title = session.title ?? strings.chat.untitledSession;
        const isActive = session.id === activeSessionId;
        return (
          <View key={session.id} style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={title}
              accessibilityState={{ selected: isActive }}
              onPress={() => {
                onClose();
                onSelect(session.id);
              }}
              style={[styles.session, isActive && { backgroundColor: theme.accentSoft }]}>
              <ThemedText numberOfLines={1}>{title}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {formatDateTime(session.created_at)}
              </ThemedText>
            </Pressable>
            <IconButton
              icon={Trash2}
              size={IconSize.medium}
              color="danger"
              accessibilityLabel={`${strings.chat.deleteSession}: ${title}`}
              onPress={() => void remove(session)}
            />
          </View>
        );
      })}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  session: {
    flex: 1,
    minHeight: MinTouchSize,
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    borderRadius: Radius.medium,
  },
});
