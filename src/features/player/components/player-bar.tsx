import { Pause, Play, RotateCcw, RotateCw } from '@/shared/icons';
import { StyleSheet, View } from 'react-native';

import { formatClock, formatDuration } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { IconSize, Spacing } from '@/shared/theme';
import { Card, Chip, IconButton, ThemedText } from '@/shared/ui';

import { PLAYER_SKIP_SECONDS } from '../constants';
import type { PlayerController } from '../types';
import { SeekBar } from './seek-bar';

interface PlayerBarProps {
  player: PlayerController;
  /** Duration reported by the backend, shown until the player knows the real one. */
  fallbackDurationSec: number | null;
}

/** Transport controls of a recording: seek bar, ±15 s, play / pause and playback speed. */
export function PlayerBar({ player, fallbackDurationSec }: PlayerBarProps) {
  const controlsDisabled = !player.isAvailable || !player.isLoaded;
  const durationLabel =
    player.duration > 0 ? formatClock(player.duration) : formatDuration(fallbackDurationSec);

  return (
    <Card style={styles.card}>
      <SeekBar
        position={player.currentTime}
        duration={player.duration}
        disabled={controlsDisabled}
        onSeek={player.seekTo}
      />
      <View style={styles.times}>
        <ThemedText type="caption" themeColor="textSecondary">
          {formatClock(player.currentTime)}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {durationLabel}
        </ThemedText>
      </View>
      <View style={styles.controls}>
        <View style={styles.side} />
        <IconButton
          icon={RotateCcw}
          accessibilityLabel={strings.player.back}
          disabled={controlsDisabled}
          onPress={() => player.seekBy(-PLAYER_SKIP_SECONDS)}
        />
        <IconButton
          icon={player.isPlaying ? Pause : Play}
          size={IconSize.large + Spacing.one}
          color="accent"
          filled
          accessibilityLabel={player.isPlaying ? strings.player.pause : strings.player.play}
          disabled={controlsDisabled}
          onPress={player.toggle}
        />
        <IconButton
          icon={RotateCw}
          accessibilityLabel={strings.player.forward}
          disabled={controlsDisabled}
          onPress={() => player.seekBy(PLAYER_SKIP_SECONDS)}
        />
        <View style={styles.side}>
          <Chip
            label={strings.player.speedValue(player.rate)}
            accessibilityLabel={`${strings.player.speed}: ${strings.player.speedValue(player.rate)}`}
            onPress={player.cycleRate}
          />
        </View>
      </View>
      {player.errorMessage && (
        <ThemedText type="caption" themeColor="danger" accessibilityLiveRegion="polite">
          {player.errorMessage}
        </ThemedText>
      )}
      {!player.isAvailable && !player.errorMessage && (
        <ThemedText type="caption" themeColor="textSecondary">
          {strings.player.unavailable}
        </ThemedText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one, paddingVertical: Spacing.two },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
  side: { flex: 1, alignItems: 'flex-end' },
});
