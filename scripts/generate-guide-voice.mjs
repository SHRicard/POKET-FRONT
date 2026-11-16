#!/usr/bin/env node
/**
 * Generates the voice of the step-by-step guide ONCE and bundles it with the app, so each bubble
 * is read instantly (no network, no ElevenLabs credits per user).
 *
 *   node scripts/generate-guide-voice.mjs          # only the clips whose text changed
 *   node scripts/generate-guide-voice.mjs --force  # every clip again (e.g. after a voice change)
 *
 * Reads ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID_ES / _EN and ELEVENLABS_MODEL_ID from the
 * environment or from ../USETEAM-POKET-BACK/.env (the key never goes into the app). A language
 * without a voice is skipped. Writes assets/guide-voice/<lang>/<step>.mp3 and
 * src/features/guide/model/guide-voice-clips.ts (do not edit that file by hand).
 *
 * Run it again whenever a text of `strings.guide.steps` changes: the app falls back to the
 * network voice for a step whose bundled clip does not match its current text.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { en } from '../src/shared/strings/en.ts';
import { es } from '../src/shared/strings/es.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BACKEND_ENV = join(ROOT, '..', 'USETEAM-POKET-BACK', '.env');
const ASSETS_DIR = join(ROOT, 'assets', 'guide-voice');
const CLIPS_MODULE = join(ROOT, 'src', 'features', 'guide', 'model', 'guide-voice-clips.ts');

const ELEVENLABS_URL = 'https://api.elevenlabs.io/v1/text-to-speech';
/** Voice only: 64 kbps sounds the same as 128 at half the size. */
const OUTPUT_FORMAT = 'mp3_44100_64';
const DEFAULT_MODEL_ID = 'eleven_multilingual_v2';
/** Premade voice every plan can use (library voices need a paid plan through the API). */
const FALLBACK_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL';
const HTTP_PAYMENT_REQUIRED = 402;

const DICTIONARIES = { es, en };
const force = process.argv.includes('--force');

/** The text the guide reads for a step (keep in sync with `guideStepSpeech`). */
const speechOf = (step) => `${step.title}. ${step.body}`;

function readBackendEnv() {
  if (!existsSync(BACKEND_ENV)) return {};
  const entries = readFileSync(BACKEND_ENV, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#') && line.includes('='))
    .map((line) => {
      const index = line.indexOf('=');
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    });
  return Object.fromEntries(entries);
}

const fileEnv = readBackendEnv();
const env = (name) => process.env[name] || fileEnv[name] || '';

/** Clips of the previous run, to skip the ones whose text did not change. */
function previousClips() {
  if (!existsSync(CLIPS_MODULE)) return {};
  const match = /\/\* CLIPS-JSON (.*) CLIPS-JSON \*\//s.exec(readFileSync(CLIPS_MODULE, 'utf8'));
  return match ? JSON.parse(match[1]) : {};
}

async function synthesize(apiKey, voiceId, modelId, text) {
  const request = (voice) =>
    fetch(`${ELEVENLABS_URL}/${encodeURIComponent(voice)}?output_format=${OUTPUT_FORMAT}`, {
      method: 'POST',
      headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: modelId }),
    });
  let voice = voiceId;
  let response = await request(voice);
  if (response.status === HTTP_PAYMENT_REQUIRED && voice !== FALLBACK_VOICE_ID) {
    voice = FALLBACK_VOICE_ID;
    response = await request(voice);
  }
  if (!response.ok) {
    throw new Error(`ElevenLabs answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }
  return { audio: Buffer.from(await response.arrayBuffer()), voice };
}

async function main() {
  const apiKey = env('ELEVENLABS_API_KEY');
  if (!apiKey) throw new Error('Missing ELEVENLABS_API_KEY (environment or ../USETEAM-POKET-BACK/.env)');
  const modelId = env('ELEVENLABS_MODEL_ID') || DEFAULT_MODEL_ID;
  const previous = previousClips();
  const clips = {};
  let usedFallback = false;

  for (const [language, dictionary] of Object.entries(DICTIONARIES)) {
    const voiceId = env(`ELEVENLABS_VOICE_ID_${language.toUpperCase()}`);
    if (!voiceId) {
      console.log(`- ${language}: no voice configured, skipped`);
      continue;
    }
    clips[language] = {};
    mkdirSync(join(ASSETS_DIR, language), { recursive: true });

    for (const [key, step] of Object.entries(dictionary.guide.steps)) {
      const text = speechOf(step);
      const file = join(ASSETS_DIR, language, `${key}.mp3`);
      const old = previous[language]?.[key];
      if (!force && old && old.text === text && old.requestedVoice === voiceId && existsSync(file)) {
        clips[language][key] = old;
        continue;
      }
      const { audio, voice } = await synthesize(apiKey, voiceId, modelId, text);
      writeFileSync(file, audio);
      clips[language][key] = { text, requestedVoice: voiceId, voice };
      if (voice !== voiceId) usedFallback = true;
      const note = voice === voiceId ? '' : ' (fallback voice: the configured one needs a paid plan)';
      console.log(`+ ${language}/${key}.mp3 ${(audio.length / 1024).toFixed(0)} KB${note}`);
    }
  }

  writeFileSync(CLIPS_MODULE, renderModule(clips));
  console.log(`Wrote ${CLIPS_MODULE.slice(ROOT.length + 1)}`);
  if (usedFallback) {
    console.log('Some clips use the fallback voice: run again with --force once the plan allows the configured one.');
  }
}

function renderModule(clips) {
  const languages = Object.entries(clips)
    .map(([language, steps]) => {
      const rows = Object.entries(steps)
        .map(
          ([key, clip]) =>
            `    ${key}: {\n      text: ${JSON.stringify(clip.text)},\n` +
            `      asset: require('../../../../assets/guide-voice/${language}/${key}.mp3'),\n    },`,
        )
        .join('\n');
      return `  ${language}: {\n${rows}\n  },`;
    })
    .join('\n');
  return `// GENERATED by scripts/generate-guide-voice.mjs: do not edit by hand, run the script again.
import type { AppLanguage } from '@/shared/strings';

import type { GuideStepKey } from './guide-steps';

export interface GuideVoiceClip {
  /** The text the clip reads: a step whose current text differs is not played from here. */
  text: string;
  /** Bundled MP3 (metro asset). */
  asset: number;
}

export const GUIDE_VOICE_CLIPS: Partial<Record<AppLanguage, Partial<Record<GuideStepKey, GuideVoiceClip>>>> = {
${languages}
};

/* CLIPS-JSON ${JSON.stringify(clips)} CLIPS-JSON */
`;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
