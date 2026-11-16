import { Network, RefreshCw, Share2 } from '@/shared/icons';
import { StyleSheet, View } from 'react-native';

import { getErrorMessage, hasErrorCode } from '@/shared/api';
import { notify } from '@/shared/lib/confirm';
import { reportError } from '@/shared/lib/report-error';
import { shareText } from '@/shared/lib/share';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { Chip, EmptyState, ErrorState, LoadingState } from '@/shared/ui';
import type { MindMap } from '@/shared/types/api';

import { useGenerateMindMapMutation, useGetMindMapQuery } from '../api/mindmap-api';
import { mindMapToMarkdown } from '../model/markdown-export';
import { MindMapCanvas } from './mind-map-canvas';

interface MindMapTabProps {
  recordingId: string;
  /** The map is generated from the transcript, so it needs one. */
  canGenerate: boolean;
}

const MINDMAP_NOT_FOUND = 'mindmap_not_found';

async function exportMarkdown(mindMap: MindMap): Promise<void> {
  try {
    await shareText(mindMapToMarkdown(mindMap.root), mindMap.root.label);
  } catch (error) {
    reportError('mindmap.export', error);
    notify(strings.errors.shareFailed);
  }
}

/** "Mapa" tab of a recording: generate / regenerate, pan & zoom, export as Markdown. */
export function MindMapTab({ recordingId, canGenerate }: MindMapTabProps) {
  const { data: mindMap, error, isLoading, refetch } = useGetMindMapQuery(recordingId);
  const [generateMindMap, generation] = useGenerateMindMapMutation();

  const generate = async () => {
    const result = await generateMindMap({ recordingId });
    if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
  };

  if (generation.isLoading) return <LoadingState message={strings.mindmap.generating} />;
  if (isLoading) return <LoadingState />;

  if (!mindMap) {
    if (error && !hasErrorCode(error, MINDMAP_NOT_FOUND)) {
      return <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;
    }
    return (
      <EmptyState
        icon={Network}
        title={strings.mindmap.emptyTitle}
        message={canGenerate ? strings.mindmap.emptyMessage : strings.mindmap.needsTranscript}
        actionLabel={canGenerate ? strings.mindmap.generate : undefined}
        onAction={() => void generate()}
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <Chip label={strings.mindmap.regenerate} icon={RefreshCw} onPress={() => void generate()} />
        <Chip
          label={strings.mindmap.exportMarkdown}
          icon={Share2}
          onPress={() => void exportMarkdown(mindMap)}
        />
      </View>
      <MindMapCanvas key={mindMap.id} root={mindMap.root} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
  },
});
