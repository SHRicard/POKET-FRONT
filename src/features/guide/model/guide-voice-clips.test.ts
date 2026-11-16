import { describe, expect, it } from '@jest/globals';

import { en } from '@/shared/strings/en';
import { es } from '@/shared/strings/es';

import { guideStepSpeech, type GuideStepKey } from './guide-steps';
import { GUIDE_VOICE_CLIPS } from './guide-voice-clips';

describe('bundled guide voice', () => {
  it('matches the current guide texts (run `npm run guide:voice` after changing them)', () => {
    for (const [language, dictionary] of [['es', es], ['en', en]] as const) {
      const clips = GUIDE_VOICE_CLIPS[language];
      if (!clips) continue;
      for (const [key, step] of Object.entries(dictionary.guide.steps)) {
        expect([language, key, clips[key as GuideStepKey]?.text]).toEqual([language, key, guideStepSpeech(step)]);
      }
    }
  });

  it('has every step in Spanish and English', () => {
    expect(Object.keys(GUIDE_VOICE_CLIPS.es ?? {})).toHaveLength(Object.keys(es.guide.steps).length);
    expect(Object.keys(GUIDE_VOICE_CLIPS.en ?? {})).toHaveLength(Object.keys(en.guide.steps).length);
  });
});
