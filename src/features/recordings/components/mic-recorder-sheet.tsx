import { Mic, Pause, Play, Square } from '@/shared/icons';
import { StyleSheet, View } from 'react-native';

import { confirm } from '@/shared/lib/confirm';
import { formatClock } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { Button, Sheet, ThemedText } from '@/shared/ui';

import { useMicRecorder, type MicPhase } from '../hooks/use-mic-recorder';

interface MicRecorderSheetProps {
  visible: boolean;
  onClose: () => void;
}

const getPhaseLabels = (): Record<MicPhase, string> => ({
  idle: strings.mic.idle,
  recording: strings.mic.recording,
  paused: strings.mic.paused,
  saving: strings.uploads.hashing,
});

function MicRecorder({ onClose }: Pick<MicRecorderSheetProps, 'onClose'>) {
  const mic = useMicRecorder(onClose);
  const isActive = mic.phase === 'recording' || mic.phase === 'paused';

  // Dismissing the sheet (backdrop / back button) while recording would lose the audio.
  const requestClose = async () => {
    if (mic.phase === 'saving') return;
    if (!isActive) {
      onClose();
      return;
    }
    const accepted = await confirm({
      title: strings.mic.discardConfirm,
      confirmLabel: strings.mic.discard,
      destructive: true,
    });
    if (accepted) mic.discard();
  };

  return (
    <Sheet visible onClose={() => void requestClose()} title={strings.mic.title}>
      <View style={styles.content}>
        <ThemedText type="title" style={styles.timer} accessibilityRole="timer">
          {formatClock(mic.elapsedSeconds)}
        </ThemedText>
        <ThemedText
          themeColor={mic.phase === 'recording' ? 'danger' : 'textSecondary'}
          accessibilityLiveRegion="polite">
          {getPhaseLabels()[mic.phase]}
        </ThemedText>
        {mic.errorMessage && (
          <ThemedText type="small" themeColor="danger" style={styles.error} accessibilityLiveRegion="polite">
            {mic.errorMessage}
          </ThemedText>
        )}

        {isActive || mic.phase === 'saving' ? (
          <View style={styles.actions}>
            {mic.phase === 'paused' ? (
              <Button label={strings.mic.resume} icon={Play} variant="secondary" onPress={mic.resume} />
            ) : (
              <Button
                label={strings.mic.pause}
                icon={Pause}
                variant="secondary"
                onPress={mic.pause}
                disabled={mic.phase === 'saving'}
              />
            )}
            <Button
              label={strings.mic.stop}
              icon={Square}
              onPress={mic.stopAndUpload}
              loading={mic.phase === 'saving'}
            />
            <Button
              label={strings.mic.discard}
              variant="ghost"
              onPress={mic.discard}
              disabled={mic.phase === 'saving'}
            />
          </View>
        ) : (
          <View style={styles.actions}>
            <Button label={strings.mic.start} icon={Mic} onPress={mic.start} />
          </View>
        )}
      </View>
    </Sheet>
  );
}

/** Phone-microphone recorder: timer, pause / resume, stop (uploads) and discard. */
export function MicRecorderSheet({ visible, onClose }: MicRecorderSheetProps) {
  // The recorder (a native resource) only exists while the sheet is open.
  return visible ? <MicRecorder onClose={onClose} /> : null;
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.three },
  timer: { fontVariant: ['tabular-nums'] },
  error: { textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: Spacing.two, marginTop: Spacing.three },
});
