import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Copy, KeyRound, Plug } from '@/shared/icons';
import { getErrorMessage } from '@/shared/api';
import { confirm, notify } from '@/shared/lib/confirm';
import { copyText } from '@/shared/lib/share';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PromptSheet,
  Screen,
  SectionHeader,
  ThemedText,
} from '@/shared/ui';
import type { AiConnection } from '@/shared/types/api';

import {
  useDecideAiConnectionRequestMutation,
  useGetAiConnectionsQuery,
  useLookupAiConnectionRequestMutation,
  useRevokeAiConnectionMutation,
} from '../api/ai-connections-api';
import { ConnectionRow } from '../components/connection-row';

/** Opened from Ajustes with a native header (title + back), so only the side and bottom edges. */
const SCREEN_EDGES = ['left', 'right', 'bottom'] as const;
/** Generous bound for a typed `XXXX-XXXX` code with spaces. */
const CODE_MAX_LENGTH = 12;
/**
 * The assistant creates the connection a few seconds after the approval (when its browser page
 * hands over the code), so the list is refreshed for a while until it shows up.
 */
const NEW_CONNECTION_POLL_MS = 3_000;
const NEW_CONNECTION_POLL_ATTEMPTS = 20;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * "Conexiones con IA": the MCP server address to paste in an assistant, the approval of a
 * pending connection with the code shown in the assistant's browser page, and the list of
 * connected assistants with revoke.
 */
export function AiConnectionsScreen() {
  // Always fresh when the screen opens: connections are created from outside the app.
  const overview = useGetAiConnectionsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [lookupRequest, lookup] = useLookupAiConnectionRequestMutation();
  const [decideRequest, decision] = useDecideAiConnectionRequestMutation();
  const [revokeConnection] = useRevokeAiConnectionMutation();
  const [isCodeOpen, setCodeOpen] = useState(false);
  const isApproving = lookup.isLoading || decision.isLoading;

  const copyUrl = async (url: string) => {
    await copyText(url);
    notify(strings.common.copied);
  };

  const approveWithCode = async (code: string) => {
    const found = await lookupRequest(code);
    if (found.error) {
      notify(strings.errors.actionFailed, getErrorMessage(found.error));
      return;
    }
    const client = found.data.client_name;
    const approve = await confirm({
      title: strings.aiConnections.approveTitle(client),
      message: strings.aiConnections.approveMessage(client),
      confirmLabel: strings.aiConnections.allow,
    });
    // Cancelling denies it, so the assistant's page stops waiting right away.
    const result = await decideRequest({ code: found.data.user_code, approve });
    if (result.error) {
      notify(strings.errors.actionFailed, getErrorMessage(result.error));
      return;
    }
    notify(approve ? strings.aiConnections.approved(client) : strings.aiConnections.denied);
    if (approve) await refreshUntilNewConnection(overview.data?.items.length ?? 0);
  };

  const refreshUntilNewConnection = async (countBefore: number) => {
    for (let attempt = 0; attempt < NEW_CONNECTION_POLL_ATTEMPTS; attempt += 1) {
      await wait(NEW_CONNECTION_POLL_MS);
      const refreshed = await overview.refetch();
      if ((refreshed.data?.items.length ?? 0) > countBefore) return;
    }
  };

  const disconnect = async (connection: AiConnection) => {
    const accepted = await confirm({
      title: strings.aiConnections.disconnectTitle(connection.client_name),
      message: strings.aiConnections.disconnectMessage,
      confirmLabel: strings.aiConnections.disconnect,
      destructive: true,
    });
    if (!accepted) return;
    const result = await revokeConnection(connection.id);
    if (result.error) {
      notify(strings.errors.actionFailed, getErrorMessage(result.error));
      return;
    }
    notify(strings.aiConnections.disconnected(connection.client_name));
  };

  if (overview.isLoading) return <LoadingState />;
  if (!overview.data) {
    return <ErrorState message={getErrorMessage(overview.error)} onRetry={() => void overview.refetch()} />;
  }
  const { mcp_url: mcpUrl, items } = overview.data;

  const header = (
    <View style={styles.header}>
      <Card style={styles.card}>
        <ThemedText type="small" themeColor="textSecondary">
          {strings.aiConnections.intro}
        </ThemedText>
        <ThemedText type="smallBold">{strings.aiConnections.serverUrlLabel}</ThemedText>
        <ThemedText selectable accessibilityLabel={strings.aiConnections.serverUrlLabel}>
          {mcpUrl}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {strings.aiConnections.serverUrlHint}
        </ThemedText>
        <Button
          label={strings.aiConnections.copyUrl}
          icon={Copy}
          variant="secondary"
          compact
          onPress={() => void copyUrl(mcpUrl)}
        />
      </Card>

      <View style={styles.approve}>
        <Button
          label={strings.aiConnections.approveWithCode}
          icon={KeyRound}
          loading={isApproving}
          onPress={() => setCodeOpen(true)}
        />
        <ThemedText type="caption" themeColor="textSecondary">
          {strings.aiConnections.approveHint}
        </ThemedText>
      </View>

      <SectionHeader title={strings.aiConnections.connectedSection} />
    </View>
  );

  return (
    <Screen edges={SCREEN_EDGES}>
      <FlatList
        data={items}
        keyExtractor={(connection) => connection.id}
        refreshing={overview.isFetching}
        onRefresh={() => void overview.refetch()}
        contentContainerStyle={styles.content}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <ConnectionRow connection={item} onDisconnect={(c) => void disconnect(c)} />
        )}
        ListEmptyComponent={
          <EmptyState
            icon={Plug}
            title={strings.aiConnections.emptyTitle}
            message={strings.aiConnections.emptyMessage}
          />
        }
      />
      <PromptSheet
        visible={isCodeOpen}
        title={strings.aiConnections.codePromptTitle}
        placeholder={strings.aiConnections.codePlaceholder}
        maxLength={CODE_MAX_LENGTH}
        confirmLabel={strings.aiConnections.continue}
        onSubmit={(code) => void approveWithCode(code)}
        onClose={() => setCodeOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.two },
  header: { gap: Spacing.three, marginBottom: Spacing.two },
  card: { gap: Spacing.two },
  approve: { gap: Spacing.two },
});
