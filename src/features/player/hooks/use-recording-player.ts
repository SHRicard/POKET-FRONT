import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';

import { getErrorMessage } from '@/shared/api';
import { reportError } from '@/shared/lib/report-error';
import { strings } from '@/shared/strings';

import { useGetRecordingAudioQuery } from '../api/player-api';
import { DEFAULT_PLAYBACK_RATE, PLAYBACK_RATES, PLAYER_UPDATE_INTERVAL_MS } from '../constants';
import type { PlayerController } from '../types';

const PLAYER_OPTIONS = { updateInterval: PLAYER_UPDATE_INTERVAL_MS } as const;
/** Playback is considered finished when it is this close to the end. */
const END_TOLERANCE_SECONDS = 0.25;

function nextRate(current: number): number {
  const index = PLAYBACK_RATES.findIndex((rate) => rate === current);
  return PLAYBACK_RATES[(index + 1) % PLAYBACK_RATES.length];
}

/**
 * Audio player of one recording. The (time-limited) URL is requested only when `enabled`,
 * i.e. once the audio has actually been uploaded.
 */
export function useRecordingPlayer(recordingId: string, enabled: boolean): PlayerController {
  const { data: audio, error } = useGetRecordingAudioQuery(recordingId, { skip: !enabled });
  const player = useAudioPlayer(audio ? { uri: audio.url } : null, PLAYER_OPTIONS);
  const status = useAudioPlayerStatus(player);
  const [rate, setRate] = useState<number>(DEFAULT_PLAYBACK_RATE);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch((modeError: unknown) =>
      reportError('player.audio-mode', modeError),
    );
  }, []);

  const duration = Number.isFinite(status.duration) ? status.duration : 0;
  const clamp = (seconds: number) => Math.min(Math.max(0, seconds), duration > 0 ? duration : seconds);

  const seekTo = (seconds: number) => {
    player.seekTo(clamp(seconds)).catch((seekError: unknown) => reportError('player.seek', seekError));
  };

  const play = () => {
    const isAtEnd = duration > 0 && status.currentTime >= duration - END_TOLERANCE_SECONDS;
    if (isAtEnd) seekTo(0);
    player.play();
  };

  const cycleRate = () => {
    const rateToApply = nextRate(rate);
    player.setPlaybackRate(rateToApply);
    setRate(rateToApply);
  };

  const playerError = status.error ? strings.player.loadFailed : null;

  return {
    isAvailable: audio !== undefined,
    isLoaded: status.isLoaded,
    isPlaying: status.playing,
    currentTime: status.currentTime,
    duration,
    rate,
    errorMessage: error ? getErrorMessage(error) : playerError,
    toggle: () => (status.playing ? player.pause() : play()),
    pause: () => player.pause(),
    seekTo,
    seekBy: (deltaSeconds) => seekTo(status.currentTime + deltaSeconds),
    seekAndPlay: (seconds) => {
      seekTo(seconds);
      player.play();
    },
    cycleRate,
  };
}
