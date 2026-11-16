import { useIsFocused } from 'expo-router';
import { ChevronRight, Pause, Play } from '@/shared/icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useRecordingPlayer } from '@/features/player';
import { formatClock, formatDayLabel, formatDuration, formatTime } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';
import type { Recording } from '@/shared/types/api';

import { getRecordingStage } from '../model/recording-stage';
import { decorativeWaveform } from '../model/waveform';

const WAVE_BARS = 44;
const TITLE_FONT_SIZE = 19;
const TITLE_LINE_HEIGHT = 25;
const WAVE_HEIGHT = 28;
const WAVE_MIN_BAR_HEIGHT = 4;
/** Alpha (hex) of the not-yet-played bars and of the "Abrir" pill on the featured background. */
const DIM_ALPHA = '73';
const PILL_ALPHA = '33';

interface LatestRecordingCardProps {
  recording: Recording;
  onOpen: (recording: Recording) => void;
}

/**
 * The newest recording, featured on top of the library: title, decorative waveform that fills
 * while it plays, and play / open buttons. The audio URL is requested on the first play.
 */
export function LatestRecordingCard({ recording, onOpen }: LatestRecordingCardProps) {
  const theme = useTheme();
  const isFocused = useIsFocused();
  const title = recording.title || strings.recordings.untitled;
  const stage = getRecordingStage(recording);
  const canPlay = recording.upload_status === 'uploaded';
  const [isArmed, setArmed] = useState(false);
  const player = useRecordingPlayer(recording.id, canPlay && isArmed);
  const playWhenLoaded = useRef(false);

  // First tap: the URL is fetched and the audio loads; start playing as soon as it is ready.
  useEffect(() => {
    if (playWhenLoaded.current && player.isLoaded) {
      playWhenLoaded.current = false;
      player.toggle();
    }
  }, [player]);

  // Leaving the tab (or opening the recording) stops the preview.
  useEffect(() => {
    if (!isFocused && player.isPlaying) player.pause();
  }, [isFocused, player]);

  const togglePlay = () => {
    if (!isArmed) {
      playWhenLoaded.current = true;
      setArmed(true);
      return;
    }
    player.toggle();
  };

  const duration = player.duration > 0 ? player.duration : (recording.duration_sec ?? 0);
  const progress = duration > 0 ? Math.min(1, player.currentTime / duration) : 0;
  const playedBars = Math.round(progress * WAVE_BARS);
  const bars = decorativeWaveform(recording.id, WAVE_BARS);
  const dimColor = `${theme.onFeatured}${DIM_ALPHA}`;
  const isLoading = isArmed && !player.isLoaded && player.errorMessage === null;

  const timeLabel =
    player.errorMessage ??
    (stage !== 'ready'
      ? strings.recordings.status[stage]
      : isArmed
        ? `${formatClock(player.currentTime)} / ${formatDuration(duration)}`
        : formatDuration(recording.duration_sec));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.recordings.openRecording(title)}
      onPress={() => onOpen(recording)}
      style={({ pressed }) => [styles.card, { backgroundColor: theme.featured, opacity: pressed ? 0.92 : 1 }]}>
      <ThemedText type="caption" themeColor="onFeatured" style={styles.eyebrow} numberOfLines={1}>
        {strings.recordings.latestLabel(formatDayLabel(recording.recorded_at), formatTime(recording.recorded_at))}
      </ThemedText>
      <ThemedText type="smallBold" themeColor="onFeatured" numberOfLines={2} style={styles.title}>
        {title}
      </ThemedText>

      <View style={styles.wave} importantForAccessibility="no-hide-descendants">
        {bars.map((height, index) => (
          <View
            // The bars never reorder: the index is a stable key.
            key={index}
            style={[
              styles.bar,
              {
                height: Math.max(WAVE_MIN_BAR_HEIGHT, height * WAVE_HEIGHT),
                backgroundColor: index < playedBars ? theme.onFeatured : dimColor,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={player.isPlaying ? strings.recordings.pauseLatest(title) : strings.recordings.playLatest(title)}
          accessibilityState={{ disabled: !canPlay || isLoading, busy: isLoading }}
          disabled={!canPlay || isLoading}
          hitSlop={Spacing.two}
          onPress={togglePlay}
          style={[styles.play, { backgroundColor: theme.onFeatured, opacity: canPlay ? 1 : 0.5 }]}>
          {player.isPlaying ? (
            <Pause color={theme.featured} fill={theme.featured} size={IconSize.small} />
          ) : (
            <Play color={theme.featured} fill={theme.featured} size={IconSize.small} />
          )}
        </Pressable>
        <ThemedText type="caption" themeColor="onFeatured" style={styles.time} numberOfLines={1}>
          {timeLabel}
        </ThemedText>
        <View style={[styles.openPill, { backgroundColor: `${theme.onFeatured}${PILL_ALPHA}` }]}>
          <ThemedText type="caption" themeColor="onFeatured" style={styles.openText}>
            {strings.recordings.openAction}
          </ThemedText>
          <ChevronRight color={theme.onFeatured} size={IconSize.small} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.three,
    marginTop: Spacing.three,
    marginBottom: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.large,
    gap: Spacing.two,
  },
  eyebrow: { fontWeight: 700, letterSpacing: 0.6, textTransform: 'uppercase', opacity: 0.85 },
  title: { fontSize: TITLE_FONT_SIZE, lineHeight: TITLE_LINE_HEIGHT, marginBottom: Spacing.one },
  wave: { height: WAVE_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: Spacing.half },
  bar: { flex: 1, borderRadius: Spacing.half },
  controls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.one },
  play: {
    width: MinTouchSize - Spacing.one,
    height: MinTouchSize - Spacing.one,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: { flex: 1, fontWeight: 600, fontVariant: ['tabular-nums'] },
  openPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.half,
    paddingLeft: Spacing.two + Spacing.one,
    paddingRight: Spacing.one + Spacing.half,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
  },
  openText: { fontWeight: 700 },
});
