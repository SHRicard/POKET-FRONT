import { Copy, History, Share2, Sparkles } from '@/shared/icons';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { notify } from '@/shared/lib/confirm';
import { reportError } from '@/shared/lib/report-error';
import { copyText, shareText } from '@/shared/lib/share';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { Card, Chip, Markdown, OptionSheet, ThemedText, type SheetOption } from '@/shared/ui';
import type { Summary } from '@/shared/types/api';

import { summaryToMarkdown } from '../model/summary-export';

interface SummaryContentProps {
  /** Newest version first. */
  summaries: readonly Summary[];
  isRegenerating: boolean;
  onSummarize: () => void;
}

/** Rendered summary with version switcher and copy / share actions. */
export function SummaryContent({ summaries, isRegenerating, onSummarize }: SummaryContentProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isVersionSheetOpen, setVersionSheetOpen] = useState(false);
  const summary = summaries.find((candidate) => candidate.id === selectedId) ?? summaries[0];

  const versionOptions: SheetOption<string>[] = summaries.map((candidate) => ({
    value: candidate.id,
    label: strings.summary.version(candidate.version),
    description: candidate.title,
  }));

  const copy = async () => {
    try {
      await copyText(summaryToMarkdown(summary));
      notify(strings.common.copied);
    } catch (error) {
      reportError('summary.copy', error);
      notify(strings.errors.actionFailed);
    }
  };

  const share = async () => {
    try {
      await shareText(summaryToMarkdown(summary), summary.title);
    } catch (error) {
      reportError('summary.share', error);
      notify(strings.errors.shareFailed);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.actions}>
        <Chip label={strings.summary.summarizeWith} icon={Sparkles} tone="accent" onPress={onSummarize} />
        {summaries.length > 1 && (
          <Chip
            label={strings.summary.version(summary.version)}
            icon={History}
            accessibilityLabel={strings.summary.versions}
            onPress={() => setVersionSheetOpen(true)}
          />
        )}
        <Chip label={strings.common.copy} icon={Copy} onPress={() => void copy()} />
        <Chip label={strings.common.share} icon={Share2} onPress={() => void share()} />
      </View>

      {isRegenerating && (
        <ThemedText type="small" themeColor="accent" accessibilityLiveRegion="polite">
          {strings.summary.requested}
        </ThemedText>
      )}

      <ThemedText type="heading" accessibilityRole="header">
        {summary.title}
      </ThemedText>

      {summary.key_points.length > 0 && (
        <Card>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {strings.summary.keyPoints}
          </ThemedText>
          {summary.key_points.map((point, index) => (
            <View key={index} style={styles.keyPoint}>
              <ThemedText themeColor="accent">•</ThemedText>
              <ThemedText style={styles.keyPointText}>{point}</ThemedText>
            </View>
          ))}
        </Card>
      )}

      <Markdown content={summary.markdown} />

      <OptionSheet
        visible={isVersionSheetOpen}
        title={strings.summary.versions}
        options={versionOptions}
        selected={summary.id}
        onSelect={setSelectedId}
        onClose={() => setVersionSheetOpen(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.five },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  keyPoint: { flexDirection: 'row', gap: Spacing.two },
  keyPointText: { flex: 1 },
});
