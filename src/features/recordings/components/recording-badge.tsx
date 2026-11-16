import { AudioLines, CircleAlert, Clock, type LucideIcon } from '@/shared/icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { IconSize, Radius, useTheme, type Theme } from '@/shared/theme';

import { isRecordingWorking, type RecordingStage } from '../model/recording-stage';

export const RECORDING_BADGE_SIZE = 36;

function badgeColors(stage: RecordingStage, theme: Theme): { background: string; foreground: string } {
  if (stage === 'error') return { background: theme.dangerSoft, foreground: theme.danger };
  if (stage === 'pending') return { background: theme.backgroundSelected, foreground: theme.textSecondary };
  return { background: theme.accentSoft, foreground: theme.accent };
}

/** Square badge that tells the recording's state at a glance (spinner while it is processed). */
export function RecordingBadge({ stage }: { stage: RecordingStage }) {
  const theme = useTheme();
  const { background, foreground } = badgeColors(stage, theme);
  const Icon: LucideIcon = stage === 'error' ? CircleAlert : stage === 'pending' ? Clock : AudioLines;

  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      {isRecordingWorking(stage) ? (
        <ActivityIndicator color={foreground} size="small" />
      ) : (
        <Icon color={foreground} size={IconSize.small} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: RECORDING_BADGE_SIZE,
    height: RECORDING_BADGE_SIZE,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
