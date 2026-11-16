import { File } from 'expo-file-system';

import { AUDIO_HEADER_PROBE_BYTES } from './audio-header';

/** Default `readHeader` dependency of the sync engine: first bytes of a local file. */
export async function readFileHeader(
  uri: string,
  length: number = AUDIO_HEADER_PROBE_BYTES,
): Promise<Uint8Array> {
  const handle = new File(uri).open();
  try {
    return await handle.readBytes(length);
  } finally {
    handle.close();
  }
}
