/**
 * Cheap sanity check on downloaded files: the original app refuses anything that
 * "does not start with an audio header".
 */
export type AudioContainer = 'mp3' | 'wav' | 'ogg' | 'flac' | 'm4a';

/** Bytes needed from the start of a file to recognise every supported container. */
export const AUDIO_HEADER_PROBE_BYTES = 12;

const ASCII = (text: string): number[] => Array.from(text, (char) => char.charCodeAt(0));

const ID3_MAGIC = ASCII('ID3');
const RIFF_MAGIC = ASCII('RIFF');
const WAVE_MAGIC = ASCII('WAVE');
const WAVE_MAGIC_OFFSET = 8;
const OGG_MAGIC = ASCII('OggS');
const FLAC_MAGIC = ASCII('fLaC');
const FTYP_MAGIC = ASCII('ftyp');
const FTYP_MAGIC_OFFSET = 4;

// MPEG audio frame header (ISO/IEC 11172-3): 11 sync bits, then version/layer/bitrate/rate fields.
const MPEG_SYNC_BYTE = 0xff;
const MPEG_SYNC_MASK = 0xe0;
const MPEG_VERSION_MASK = 0x18;
const MPEG_VERSION_RESERVED = 0x08;
const MPEG_LAYER_MASK = 0x06;
const MPEG_LAYER_RESERVED = 0x00;
const MPEG_BITRATE_MASK = 0xf0;
const MPEG_BITRATE_INVALID = 0xf0;
const MPEG_SAMPLE_RATE_MASK = 0x0c;
const MPEG_SAMPLE_RATE_RESERVED = 0x0c;
const MPEG_HEADER_BYTES = 3;

function hasMagic(bytes: Uint8Array, magic: readonly number[], offset = 0): boolean {
  if (bytes.length < offset + magic.length) return false;
  return magic.every((value, index) => bytes[offset + index] === value);
}

function isMpegFrameHeader(bytes: Uint8Array): boolean {
  if (bytes.length < MPEG_HEADER_BYTES) return false;
  const [sync, flags, rates] = bytes;
  return (
    sync === MPEG_SYNC_BYTE &&
    (flags & MPEG_SYNC_MASK) === MPEG_SYNC_MASK &&
    (flags & MPEG_VERSION_MASK) !== MPEG_VERSION_RESERVED &&
    (flags & MPEG_LAYER_MASK) !== MPEG_LAYER_RESERVED &&
    (rates & MPEG_BITRATE_MASK) !== MPEG_BITRATE_INVALID &&
    (rates & MPEG_SAMPLE_RATE_MASK) !== MPEG_SAMPLE_RATE_RESERVED
  );
}

/** Identifies the audio container from the first bytes of a file, or `null` if unknown. */
export function detectAudioContainer(bytes: Uint8Array): AudioContainer | null {
  if (hasMagic(bytes, ID3_MAGIC) || isMpegFrameHeader(bytes)) return 'mp3';
  if (hasMagic(bytes, RIFF_MAGIC) && hasMagic(bytes, WAVE_MAGIC, WAVE_MAGIC_OFFSET)) return 'wav';
  if (hasMagic(bytes, OGG_MAGIC)) return 'ogg';
  if (hasMagic(bytes, FLAC_MAGIC)) return 'flac';
  if (hasMagic(bytes, FTYP_MAGIC, FTYP_MAGIC_OFFSET)) return 'm4a';
  return null;
}

export function hasAudioHeader(bytes: Uint8Array): boolean {
  return detectAudioContainer(bytes) !== null;
}
