import { Languages, Pencil, UserPen } from '@/shared/icons';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import type { PlayerController } from '@/features/player';
import { getErrorMessage } from '@/shared/api';
import { notify } from '@/shared/lib/confirm';
import { strings } from '@/shared/strings';
import { Spacing, useSpeakerPalette } from '@/shared/theme';
import { Chip, OptionSheet, PromptSheet, SearchField, ThemedText, type SheetOption } from '@/shared/ui';
import type { Transcript, TranscriptSegment } from '@/shared/types/api';

import { useEditTranscriptMutation, useRenameSpeakerMutation } from '../api/transcript-api';
import { buildSpeakerIndex, filterSegments, findActiveSegmentId, speakerDisplayName } from '../model/segments';
import { SegmentRow } from './segment-row';

interface TranscriptViewProps {
  transcript: Transcript;
  player: PlayerController;
  onRetranscribe: () => void;
  /** Names offered when renaming a speaker (the attendees of the linked meeting). */
  speakerSuggestions?: readonly string[];
}

type SegmentAction = 'edit_text' | 'rename_speaker';
type Dialog = { kind: 'actions' | SegmentAction; segment: TranscriptSegment } | null;

const getSegmentActions = (): readonly SheetOption<SegmentAction>[] => [
  { value: 'edit_text', label: strings.transcript.editSegment, icon: Pencil },
  { value: 'rename_speaker', label: strings.transcript.renameSpeaker, icon: UserPen },
];

/** Searchable list of segments with playback sync, speaker renaming and text editing. */
export function TranscriptView({ transcript, player, onRetranscribe, speakerSuggestions }: TranscriptViewProps) {
  const palette = useSpeakerPalette();
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [renameSpeaker] = useRenameSpeakerMutation();
  const [editTranscript] = useEditTranscriptMutation();

  const speakerIndex = buildSpeakerIndex(transcript.segments);
  const visibleSegments = filterSegments(transcript.segments, query);
  const activeSegmentId = findActiveSegmentId(transcript.segments, player.currentTime);
  const isSearching = query.trim().length > 0;
  const closeDialog = () => setDialog(null);

  const colorFor = (segment: TranscriptSegment) =>
    palette[(speakerIndex.get(segment.speaker_label) ?? 0) % palette.length];

  const saveSpeakerName = async (segment: TranscriptSegment, name: string) => {
    const result = await renameSpeaker({
      recording_id: transcript.recording_id,
      speaker_label: segment.speaker_label,
      name,
    });
    if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
  };

  const saveSegmentText = async (segment: TranscriptSegment, text: string) => {
    if (text === segment.text) return;
    const result = await editTranscript({
      recording_id: transcript.recording_id,
      base_version: transcript.version,
      edits: [{ segment_id: segment.id, text }],
    });
    if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
  };

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <SearchField value={query} onChangeText={setQuery} placeholder={strings.transcript.searchPlaceholder} />
        <View style={styles.toolbarRow}>
          <Chip label={strings.detail.retranscribe} icon={Languages} onPress={onRetranscribe} />
          {isSearching && (
            <ThemedText type="caption" themeColor="textSecondary" accessibilityLiveRegion="polite">
              {strings.transcript.matches(visibleSegments.length)}
            </ThemedText>
          )}
        </View>
      </View>

      <FlatList
        data={visibleSegments}
        keyExtractor={(segment) => segment.id}
        extraData={activeSegmentId}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <SegmentRow
            segment={item}
            speakerColor={colorFor(item)}
            isActive={item.id === activeSegmentId}
            onPlay={(segment) => player.seekAndPlay(segment.start_time)}
            onOpenActions={(segment) => setDialog({ kind: 'actions', segment })}
          />
        )}
        ListEmptyComponent={
          <ThemedText type="small" themeColor="textSecondary" style={styles.noMatches}>
            {strings.transcript.noMatches}
          </ThemedText>
        }
      />

      <OptionSheet
        visible={dialog?.kind === 'actions'}
        options={getSegmentActions()}
        onSelect={(action) => dialog && setDialog({ kind: action, segment: dialog.segment })}
        onClose={closeDialog}
      />
      <PromptSheet
        visible={dialog?.kind === 'rename_speaker'}
        title={strings.transcript.renameSpeaker}
        placeholder={strings.transcript.speakerName}
        initialValue={dialog ? speakerDisplayName(dialog.segment) : ''}
        suggestions={speakerSuggestions}
        suggestionsLabel={strings.transcript.meetingAttendees}
        onSubmit={(name) => dialog && void saveSpeakerName(dialog.segment, name)}
        onClose={closeDialog}
      />
      <PromptSheet
        visible={dialog?.kind === 'edit_text'}
        title={strings.transcript.editSegment}
        initialValue={dialog?.segment.text ?? ''}
        multiline
        onSubmit={(text) => dialog && void saveSegmentText(dialog.segment, text)}
        onClose={closeDialog}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  toolbar: { paddingHorizontal: Spacing.three, gap: Spacing.two, paddingBottom: Spacing.two },
  toolbarRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  list: { paddingBottom: Spacing.five },
  noMatches: { textAlign: 'center', padding: Spacing.four },
});
