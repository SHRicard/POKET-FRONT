import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarSearch, CalendarX, Ellipsis, Languages, Send, Sparkles, Trash2 } from '@/shared/icons';
import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { lookUpMeeting } from '@/features/calendar';
import { RecordingChat } from '@/features/chat';
import {
  useExportToGoogleDriveMutation,
  useExportToNotionMutation,
  useExportToOneDriveMutation,
  useGetIntegrationsQuery,
} from '@/features/integrations';
import { MindMapTab } from '@/features/mindmap';
import { PlayerBar, useRecordingPlayer, type PlayerController } from '@/features/player';
import { SummarizeSheet, SummaryTab } from '@/features/summary';
import { TaskList } from '@/features/tasks';
import { RetranscribeSheet, TranscriptTab } from '@/features/transcript';
import { getErrorMessage } from '@/shared/api';
import { confirm, notify } from '@/shared/lib/confirm';
import { formatDateTime, formatTime } from '@/shared/lib/format';
import { reportError } from '@/shared/lib/report-error';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import {
  ErrorState,
  IconButton,
  LoadingState,
  OptionSheet,
  Screen,
  SegmentedControl,
  type SegmentOption,
  type SheetOption,
} from '@/shared/ui';
import type { Recording, UpdateRecordingRequest } from '@/shared/types/api';

import {
  useDeleteRecordingMutation,
  useGetRecordingQuery,
  useUpdateRecordingMutation,
} from '../api/recordings-api';
import { RecordingHeader } from '../components/recording-header';
import { useRecordingProcessing } from '../hooks/use-recording-processing';

type DetailTab = 'summary' | 'transcript' | 'tasks' | 'mindmap' | 'ask';
type MenuAction =
  | 'retranscribe'
  | 'regenerate_summary'
  | 'find_meeting'
  | 'unlink_meeting'
  | 'send_to_notion'
  | 'send_to_google_drive'
  | 'send_to_onedrive'
  | 'move_to_trash';
type OpenSheet = 'menu' | 'retranscribe' | 'summarize' | null;

const SCREEN_EDGES = ['left', 'right', 'bottom'] as const;

const getTabs = (): readonly SegmentOption<DetailTab>[] => [
  { value: 'summary', label: strings.detail.tabs.summary },
  { value: 'transcript', label: strings.detail.tabs.transcript },
  { value: 'tasks', label: strings.detail.tabs.tasks },
  { value: 'mindmap', label: strings.detail.tabs.mindmap },
  { value: 'ask', label: strings.detail.tabs.ask },
];

interface MenuState {
  hasMeeting: boolean;
  hasNotion: boolean;
  hasGoogleDrive: boolean;
  hasOneDrive: boolean;
}

const getMenuOptions = ({ hasMeeting, hasNotion, hasGoogleDrive, hasOneDrive }: MenuState): readonly SheetOption<MenuAction>[] => [
  { value: 'retranscribe', label: strings.detail.retranscribe, icon: Languages },
  { value: 'regenerate_summary', label: strings.detail.regenerateSummary, icon: Sparkles },
  hasMeeting
    ? { value: 'unlink_meeting', label: strings.detail.unlinkMeeting, icon: CalendarX }
    : { value: 'find_meeting', label: strings.detail.findMeeting, icon: CalendarSearch },
  ...(hasNotion
    ? [{ value: 'send_to_notion' as const, label: strings.detail.sendToNotion, icon: Send }]
    : []),
  ...(hasGoogleDrive
    ? [{ value: 'send_to_google_drive' as const, label: strings.detail.sendToGoogleDrive, icon: Send }]
    : []),
  ...(hasOneDrive ? [{ value: 'send_to_onedrive' as const, label: strings.detail.sendToOneDrive, icon: Send }] : []),
  { value: 'move_to_trash', label: strings.detail.moveToTrash, icon: Trash2, destructive: true },
];

interface TabContentProps {
  tab: DetailTab;
  recording: Recording;
  player: PlayerController;
}

function TabContent({ tab, recording, player }: TabContentProps) {
  switch (tab) {
    case 'summary':
      return <SummaryTab recording={recording} />;
    case 'transcript':
      return <TranscriptTab recording={recording} player={player} />;
    case 'tasks':
      return <TaskList recordingId={recording.id} />;
    case 'mindmap':
      return (
        <MindMapTab
          recordingId={recording.id}
          canGenerate={recording.transcription_status === 'completed'}
        />
      );
    case 'ask':
      return <RecordingChat recordingId={recording.id} />;
  }
}

/** Parses the `t` route param (seconds to start playing from, used by chat citations). */
function parseStartTime(raw: string | string[] | undefined): number | null {
  const value = Number(Array.isArray(raw) ? raw[0] : raw);
  return raw !== undefined && Number.isFinite(value) && value >= 0 ? value : null;
}

/** Recording detail: header, player and the Resumen / Transcripción / Tareas / Mapa / Preguntar tabs. */
export function RecordingDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; t?: string }>();
  const recordingId = params.id;
  const startTime = parseStartTime(params.t);

  const { data: detail, error, isLoading, refetch } = useGetRecordingQuery(recordingId);
  const recording = detail?.recording;
  const [updateRecording] = useUpdateRecordingMutation();
  const [deleteRecording] = useDeleteRecordingMutation();
  const { data: integrations } = useGetIntegrationsQuery();
  const notion = integrations?.notion.connection ?? null;
  const googleDrive = integrations?.google_drive.connection ?? null;
  const [exportToNotion] = useExportToNotionMutation();
  const [exportToGoogleDrive] = useExportToGoogleDriveMutation();
  const oneDrive = integrations?.onedrive.connection ?? null;
  const [exportToOneDrive] = useExportToOneDriveMutation();
  const [tab, setTab] = useState<DetailTab>(startTime === null ? 'summary' : 'transcript');
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null);

  useRecordingProcessing(recording);
  const player = useRecordingPlayer(recordingId, recording?.upload_status === 'uploaded');

  // A citation opens the recording at an exact moment: seek there once the audio is loaded.
  const hasAppliedStartTime = useRef(false);
  const { isLoaded, seekAndPlay } = player;
  useEffect(() => {
    if (startTime === null || !isLoaded || hasAppliedStartTime.current) return;
    hasAppliedStartTime.current = true;
    seekAndPlay(startTime);
  }, [startTime, isLoaded, seekAndPlay]);

  const update = async (changes: Omit<UpdateRecordingRequest, 'id'>) => {
    const result = await updateRecording({ id: recordingId, ...changes });
    if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
  };

  const moveToTrash = async () => {
    const accepted = await confirm({
      title: strings.detail.moveToTrash,
      message: strings.detail.moveToTrashConfirm,
      confirmLabel: strings.detail.moveToTrash,
      destructive: true,
    });
    if (!accepted) return;
    const result = await deleteRecording(recordingId);
    if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
    else router.back();
  };

  /** Looks in the phone calendar for the meeting at the time of the recording and links it. */
  const findMeeting = async (recordedAt: string) => {
    let lookup: Awaited<ReturnType<typeof lookUpMeeting>>;
    try {
      lookup = await lookUpMeeting(recordedAt);
    } catch (lookupError) {
      reportError('detail.find_meeting', lookupError);
      notify(strings.errors.actionFailed);
      return;
    }
    if (lookup.kind === 'disabled') {
      const goToSettings = await confirm({
        title: strings.detail.calendarOffTitle,
        message: strings.detail.calendarOffMessage,
        confirmLabel: strings.detail.goToCalendarSettings,
      });
      if (goToSettings) router.push('/calendar');
      return;
    }
    if (lookup.kind === 'not_found') {
      notify(strings.detail.meetingNotFound, formatDateTime(recordedAt));
      return;
    }
    const { event } = lookup;
    const accepted = await confirm({
      title: strings.detail.linkMeetingTitle(event.title),
      message: strings.detail.linkMeetingMessage(`${formatTime(event.starts_at)} – ${formatTime(event.ends_at)}`),
      confirmLabel: strings.detail.linkMeeting,
    });
    if (!accepted) return;
    const result = await updateRecording({ id: recordingId, calendar_event: event });
    if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
    else notify(strings.detail.meetingLinked);
  };

  const unlinkMeeting = async () => {
    const result = await updateRecording({ id: recordingId, calendar_event: null });
    if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
    else notify(strings.detail.meetingUnlinked);
  };

  /** Writes the recording to the user's Notion page now and offers to open it. */
  const sendToNotion = async () => {
    if (!notion?.target) {
      const goToIntegrations = await confirm({
        title: strings.detail.notionTargetMissingTitle,
        message: strings.detail.notionTargetMissingMessage,
        confirmLabel: strings.detail.goToIntegrations,
      });
      if (goToIntegrations) router.push('/integrations');
      return;
    }
    const result = await exportToNotion(recordingId);
    if (result.error) {
      notify(strings.errors.actionFailed, getErrorMessage(result.error));
      return;
    }
    const pageUrl = result.data.url;
    if (!pageUrl) {
      notify(strings.detail.sentToNotion, strings.detail.sentToNotionMessage);
      return;
    }
    const open = await confirm({
      title: strings.detail.sentToNotion,
      message: strings.detail.sentToNotionMessage,
      confirmLabel: strings.detail.openInNotion,
    });
    if (open) Linking.openURL(pageUrl).catch((error: unknown) => reportError('detail.open_notion', error));
  };

  /** Writes the recording as a document in the app's folder of a cloud drive now and offers to open it. */
  const sendToFolder = async (
    run: () => Promise<{ data?: { url: string | null }; error?: unknown }>,
    copy: { sent: string; message: string; open: string },
  ) => {
    const result = await run();
    if (!result.data) {
      notify(strings.errors.actionFailed, getErrorMessage(result.error));
      return;
    }
    const documentUrl = result.data.url;
    if (!documentUrl) {
      notify(copy.sent, copy.message);
      return;
    }
    const open = await confirm({ title: copy.sent, message: copy.message, confirmLabel: copy.open });
    if (open) Linking.openURL(documentUrl).catch((error: unknown) => reportError('detail.open_document', error));
  };

  const sendToGoogleDrive = () =>
    sendToFolder(() => exportToGoogleDrive(recordingId), {
      sent: strings.detail.sentToGoogleDrive,
      message: strings.detail.sentToGoogleDriveMessage,
      open: strings.detail.openInGoogleDrive,
    });

  const sendToOneDrive = () =>
    sendToFolder(() => exportToOneDrive(recordingId), {
      sent: strings.detail.sentToOneDrive,
      message: strings.detail.sentToOneDriveMessage,
      open: strings.detail.openInOneDrive,
    });

  const runMenuAction = (action: MenuAction) => {
    if (action === 'retranscribe') setOpenSheet('retranscribe');
    else if (action === 'regenerate_summary') setOpenSheet('summarize');
    else if (action === 'find_meeting') void (recording && findMeeting(recording.recorded_at));
    else if (action === 'unlink_meeting') void unlinkMeeting();
    else if (action === 'send_to_notion') void sendToNotion();
    else if (action === 'send_to_google_drive') void sendToGoogleDrive();
    else if (action === 'send_to_onedrive') void sendToOneDrive();
    else void moveToTrash();
  };

  const closeSheet = () => setOpenSheet(null);

  if (isLoading) return <LoadingState />;
  if (!recording) {
    return (
      <ErrorState
        title={strings.detail.notFound}
        message={getErrorMessage(error)}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <Screen edges={SCREEN_EDGES}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon={Ellipsis}
              accessibilityLabel={strings.detail.menu}
              onPress={() => setOpenSheet('menu')}
            />
          ),
        }}
      />
      <RecordingHeader recording={recording} onUpdate={(changes) => void update(changes)} />
      <View style={styles.player}>
        <PlayerBar player={player} fallbackDurationSec={recording.duration_sec} />
      </View>
      <SegmentedControl options={getTabs()} value={tab} onChange={setTab} />
      <View style={styles.tabContent}>
        <TabContent tab={tab} recording={recording} player={player} />
      </View>

      <OptionSheet
        visible={openSheet === 'menu'}
        options={getMenuOptions({
          hasMeeting: Boolean(recording.calendar_event),
          hasNotion: notion !== null,
          hasGoogleDrive: googleDrive !== null,
          hasOneDrive: oneDrive !== null,
        })}
        onSelect={runMenuAction}
        onClose={closeSheet}
      />
      <RetranscribeSheet
        recordingId={recordingId}
        visible={openSheet === 'retranscribe'}
        currentLanguage={recording.language}
        onClose={closeSheet}
      />
      <SummarizeSheet
        recordingId={recordingId}
        visible={openSheet === 'summarize'}
        selectedTemplateId={detail.summary?.template_id}
        onClose={closeSheet}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  player: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  tabContent: { flex: 1 },
});
