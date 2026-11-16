import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useEffect } from 'react';

import { hasErrorCode } from '@/shared/api';
import { reportError } from '@/shared/lib/report-error';
import { getLanguage } from '@/shared/strings';

import { loadGuideSpeech } from '../api/guide-speech';
import { GUIDE_VOICE_CLIPS } from '../model/guide-voice-clips';
import type { GuideStepKey } from '../model/guide-steps';

const SPEECH_NOT_CONFIGURED = 'speech_not_configured';

export interface GuideSpeech {
  key: GuideStepKey;
  text: string;
}

/**
 * Reads the guide's current bubble aloud. The clip bundled with the app plays at once; a step
 * whose text changed since the clips were generated (or a language without clips) is read by
 * the backend voice instead. `null` or `enabled: false` keeps quiet. A language without a voice
 * stays silent; other failures are reported and the guide goes on, silent.
 */
export function useGuideVoice(speech: GuideSpeech | null, enabled: boolean) {
  const player = useAudioPlayer(null);
  const key = speech?.key;
  const text = speech?.text;

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch((error: unknown) =>
      reportError('guide.audio-mode', error),
    );
  }, []);

  useEffect(() => {
    player.pause();
    if (!key || !text || !enabled) return undefined;

    const language = getLanguage();
    const bundled = GUIDE_VOICE_CLIPS[language]?.[key];
    if (bundled?.text === text) {
      player.replace(bundled.asset);
      player.play();
      return undefined;
    }

    let isCancelled = false;
    loadGuideSpeech(text, language)
      .then((uri) => {
        if (isCancelled) return;
        player.replace({ uri });
        player.play();
      })
      .catch((error: unknown) => {
        // No voice for this language on the backend (e.g. English for now): text only, as intended.
        if (hasErrorCode(error, SPEECH_NOT_CONFIGURED)) return;
        reportError('guide.voice', error);
      });
    return () => {
      isCancelled = true;
    };
  }, [key, text, enabled, player]);

}
