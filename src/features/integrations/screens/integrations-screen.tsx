import { useState } from 'react';
import { Linking, ScrollView, StyleSheet } from 'react-native';

import { CloudUpload, HardDrive } from '@/shared/icons';
import { getErrorMessage } from '@/shared/api';
import { confirm, notify } from '@/shared/lib/confirm';
import { reportError } from '@/shared/lib/report-error';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { ErrorState, LoadingState, Screen, ThemedText } from '@/shared/ui';
import type { IntegrationsOverview, NotionPageOption } from '@/shared/types/api';

import {
  useConnectGoogleDriveMutation,
  useConnectNotionMutation,
  useConnectOneDriveMutation,
  useDisconnectGoogleDriveMutation,
  useDisconnectNotionMutation,
  useDisconnectOneDriveMutation,
  useGetIntegrationsQuery,
  useUpdateGoogleDriveMutation,
  useUpdateNotionMutation,
  useUpdateOneDriveMutation,
} from '../api/integrations-api';
import { FolderExportCard } from '../components/folder-export-card';
import { NotionCard } from '../components/notion-card';
import { NotionPagesSheet } from '../components/notion-pages-sheet';
import { useProviderConnect } from '../hooks/use-provider-connect';

/** Opened from Ajustes with a native header (title + back), so only the side and bottom edges. */
const SCREEN_EDGES = ['left', 'right', 'bottom'] as const;

/** Mutation results: shows the error, tells whether it worked. */
function succeeded(result: { error?: unknown }): boolean {
  if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
  return !result.error;
}

const openUrl = (url: string) => {
  Linking.openURL(url).catch((error: unknown) => reportError('integrations.open_url', error));
};

const confirmDisconnect = (name: string, message: string) =>
  confirm({
    title: strings.integrations.disconnectTitle(name),
    message,
    confirmLabel: strings.integrations.disconnect,
    destructive: true,
  });

/** Ajustes → Integraciones: export processed recordings to Notion, Google Drive and OneDrive. */
export function IntegrationsScreen() {
  const overview = useGetIntegrationsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [startNotion] = useConnectNotionMutation();
  const [updateNotion] = useUpdateNotionMutation();
  const [disconnectNotion] = useDisconnectNotionMutation();
  const [startGoogleDrive] = useConnectGoogleDriveMutation();
  const [updateGoogleDrive] = useUpdateGoogleDriveMutation();
  const [disconnectGoogleDrive] = useDisconnectGoogleDriveMutation();
  const [startOneDrive] = useConnectOneDriveMutation();
  const [updateOneDrive] = useUpdateOneDriveMutation();
  const [disconnectOneDrive] = useDisconnectOneDriveMutation();
  const [isPickingPage, setPickingPage] = useState(false);

  const names = {
    notion: strings.integrations.notion,
    googleDrive: strings.integrations.googleDrive,
    oneDrive: strings.integrations.oneDrive,
  };

  /** After a consent flow: refresh, and greet when the provider is now connected. */
  const afterConnect =
    (isConnected: (data: IntegrationsOverview) => boolean, onConnected: (data: IntegrationsOverview) => void) =>
    (status: string) => {
      void overview.refetch().then((refreshed) => {
        if (status === 'connected' && refreshed.data && isConnected(refreshed.data)) onConnected(refreshed.data);
      });
    };

  const notionConnect = useProviderConnect(
    names.notion,
    startNotion,
    afterConnect(
      (data) => data.notion.connection !== null,
      (data) => {
        if (data.notion.connection?.target) {
          notify(strings.integrations.connectedNotice(names.notion));
          return;
        }
        // Right after connecting, the next step is choosing where recordings go.
        notify(strings.integrations.connectedNotice(names.notion), strings.integrations.connectedNoticeMessage);
        setPickingPage(true);
      },
    ),
  );
  const driveConnect = useProviderConnect(
    names.googleDrive,
    startGoogleDrive,
    afterConnect(
      (data) => data.google_drive.connection !== null,
      () => notify(strings.integrations.connectedNotice(names.googleDrive), strings.integrations.driveConnectedMessage),
    ),
  );
  const oneDriveConnect = useProviderConnect(
    names.oneDrive,
    startOneDrive,
    afterConnect(
      (data) => data.onedrive.connection !== null,
      () => notify(strings.integrations.connectedNotice(names.oneDrive), strings.integrations.oneDriveConnectedMessage),
    ),
  );

  const chooseTarget = async (page: NotionPageOption) => {
    setPickingPage(false);
    if (succeeded(await updateNotion({ target_id: page.id }))) {
      notify(strings.integrations.targetSaved(page.title || strings.integrations.untitledPage));
    }
  };

  const disconnect = async (name: string, message: string, run: () => Promise<{ error?: unknown }>) => {
    if (!(await confirmDisconnect(name, message))) return;
    if (succeeded(await run())) notify(strings.integrations.disconnected(name));
  };

  if (overview.isLoading) return <LoadingState />;
  if (!overview.data) {
    return <ErrorState message={getErrorMessage(overview.error)} onRetry={() => void overview.refetch()} />;
  }
  const { notion, google_drive: googleDrive, onedrive: oneDrive } = overview.data;

  return (
    <Screen edges={SCREEN_EDGES}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="small" themeColor="textSecondary">
          {strings.integrations.intro}
        </ThemedText>

        <NotionCard
          overview={notion}
          isConnecting={notionConnect.isConnecting}
          onConnect={() => void notionConnect.connect()}
          onChooseTarget={() => setPickingPage(true)}
          onAutoExportChange={(auto_export) => void updateNotion({ auto_export }).then(succeeded)}
          onDisconnect={() =>
            void disconnect(names.notion, strings.integrations.disconnectMessage, () => disconnectNotion())
          }
        />

        <FolderExportCard
          name={names.googleDrive}
          icon={HardDrive}
          description={strings.integrations.googleDriveDescription}
          privacyNote={strings.integrations.googleDrivePrivacy}
          overview={googleDrive}
          isConnecting={driveConnect.isConnecting}
          onConnect={() => void driveConnect.connect()}
          onOpenFolder={openUrl}
          onAutoExportChange={(auto_export) => void updateGoogleDrive({ auto_export }).then(succeeded)}
          onDisconnect={() =>
            void disconnect(names.googleDrive, strings.integrations.driveDisconnectMessage, () =>
              disconnectGoogleDrive(),
            )
          }
        />

        <FolderExportCard
          name={names.oneDrive}
          icon={CloudUpload}
          description={strings.integrations.oneDriveDescription}
          overview={oneDrive}
          isConnecting={oneDriveConnect.isConnecting}
          onConnect={() => void oneDriveConnect.connect()}
          onOpenFolder={openUrl}
          onAutoExportChange={(auto_export) => void updateOneDrive({ auto_export }).then(succeeded)}
          onDisconnect={() =>
            void disconnect(names.oneDrive, strings.integrations.oneDriveDisconnectMessage, () =>
              disconnectOneDrive(),
            )
          }
        />
      </ScrollView>

      <NotionPagesSheet
        visible={isPickingPage}
        selectedId={notion.connection?.target?.id ?? null}
        onSelect={(page) => void chooseTarget(page)}
        onSharePages={() => {
          setPickingPage(false);
          void notionConnect.connect();
        }}
        onClose={() => setPickingPage(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.four },
});
