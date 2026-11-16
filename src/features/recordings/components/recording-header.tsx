import { Star } from '@/shared/icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getPipelineErrorMessage } from '@/shared/api';
import { formatDateTime, formatDuration } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { IconButton, PromptSheet, ThemedText } from '@/shared/ui';
import type { Recording, UpdateRecordingRequest } from '@/shared/types/api';

import { MeetingInfo } from './meeting-info';
import { RecordingStatusChip } from './recording-status-chip';
import { TagsEditor } from './tags-editor';

interface RecordingHeaderProps {
  recording: Recording;
  onUpdate: (changes: Omit<UpdateRecordingRequest, 'id'>) => void;
}

/** Title (tap to edit), date · duration, status, favorite toggle and tags of a recording. */
export function RecordingHeader({ recording, onUpdate }: RecordingHeaderProps) {
  const [isEditingTitle, setEditingTitle] = useState(false);
  const title = recording.title || strings.recordings.untitled;

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${strings.detail.editTitle}: ${title}`}
          onPress={() => setEditingTitle(true)}
          style={styles.title}>
          <ThemedText type="heading" numberOfLines={2}>
            {title}
          </ThemedText>
        </Pressable>
        <IconButton
          icon={Star}
          color={recording.is_favorite ? 'warning' : 'textSecondary'}
          solid={recording.is_favorite}
          accessibilityLabel={
            recording.is_favorite ? strings.recordings.favoriteOff : strings.recordings.favoriteOn
          }
          onPress={() => onUpdate({ is_favorite: !recording.is_favorite })}
        />
      </View>
      <View style={styles.meta}>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.metaText}>
          {`${formatDateTime(recording.recorded_at)} · ${formatDuration(recording.duration_sec)}`}
        </ThemedText>
        <RecordingStatusChip recording={recording} />
      </View>
      {recording.calendar_event && <MeetingInfo event={recording.calendar_event} />}
      {recording.error && (
        <ThemedText type="caption" themeColor="danger">
          {`${strings.detail.processingFailed}: ${getPipelineErrorMessage(recording.error)}`}
        </ThemedText>
      )}
      <TagsEditor tags={recording.tags} onChange={(tags) => onUpdate({ tags })} />
      <PromptSheet
        visible={isEditingTitle}
        title={strings.detail.editTitle}
        placeholder={strings.detail.titlePlaceholder}
        initialValue={recording.title}
        onSubmit={(nextTitle) => onUpdate({ title: nextTitle })}
        onClose={() => setEditingTitle(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: Spacing.three, gap: Spacing.one },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  title: { flex: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  metaText: { flex: 1 },
});
