import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';

import { apiErrorFromResponse } from '@/shared/api';
import { authorizedFetch } from '@/shared/api/authorized-fetch';
import type { AppLanguage } from '@/shared/strings';

/** Cached voice clips: the guide reads the same texts every time. */
const CACHE_DIR = 'guide-voice';
/** Set by the backend when a premade voice read the text instead of the language's voice. */
const FALLBACK_HEADER = 'X-Speech-Fallback';

async function readErrorBody(response: Awaited<ReturnType<typeof authorizedFetch>>): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/**
 * Local MP3 of `text` read aloud by the voice of `language` (`POST /speech`, ElevenLabs on the
 * backend). Kept in the cache directory, so each text is generated once per phone and language.
 */
export async function loadGuideSpeech(text: string, language: AppLanguage): Promise<string> {
  const name = await digestStringAsync(CryptoDigestAlgorithm.SHA256, `${language}\n${text}`);
  const directory = new Directory(Paths.cache, CACHE_DIR);
  directory.create({ intermediates: true, idempotent: true });
  const file = new File(directory, `${name}.mp3`);
  if (file.exists) return file.uri;

  const response = await authorizedFetch('/speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, language }),
  });
  if (!response.ok) throw apiErrorFromResponse(response.status, await readErrorBody(response));

  const bytes = new Uint8Array(await response.arrayBuffer());
  // Read by a fallback voice (plan limit): saved apart and never reused, so the real voice comes later.
  const target = response.headers.get(FALLBACK_HEADER) === 'true' ? new File(directory, `${name}.fallback.mp3`) : file;
  target.create({ overwrite: true });
  await target.write(bytes);
  return target.uri;
}
