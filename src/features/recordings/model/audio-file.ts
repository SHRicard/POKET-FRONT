import { BYTES_PER_MB } from '@/shared/lib/constants';
import { strings } from '@/shared/strings';
import type { AppDefaults } from '@/shared/types/api';

import { FALLBACK_AUDIO_EXTENSIONS, FALLBACK_MAX_UPLOAD_MB } from '../constants';

const FALLBACK_MIME = 'application/octet-stream';

const MIME_BY_EXTENSION: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
  webm: 'audio/webm',
  flac: 'audio/flac',
};

export const FALLBACK_APP_DEFAULTS: AppDefaults = {
  max_upload_file_size_mb: FALLBACK_MAX_UPLOAD_MB,
  allowed_audio_extensions: FALLBACK_AUDIO_EXTENSIONS,
};

/** Lower-case extension without the dot (`"Meeting.MP3"` → `"mp3"`), or `""`. */
function fileExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  return dotIndex <= 0 ? '' : fileName.slice(dotIndex + 1).toLowerCase();
}

export function titleFromFileName(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  return dotIndex <= 0 ? fileName : fileName.slice(0, dotIndex);
}

/** The extension is more reliable than the MIME type reported by the system picker. */
export function mimeForAudioFile(fileName: string, reportedMime?: string): string {
  return MIME_BY_EXTENSION[fileExtension(fileName)] ?? reportedMime ?? FALLBACK_MIME;
}

interface CandidateFile {
  name: string;
  sizeBytes?: number;
}

/** Returns the reason a file cannot be imported, or `null` when it is acceptable. */
export function validateAudioFile(file: CandidateFile, defaults: AppDefaults): string | null {
  const allowed = defaults.allowed_audio_extensions.map((extension) => extension.toLowerCase());
  if (!allowed.includes(fileExtension(file.name))) {
    const formats = allowed.map((extension) => `.${extension}`).join(', ');
    return `"${file.name}": ${strings.importAudio.unsupportedFormat(formats)}`;
  }
  const maxBytes = defaults.max_upload_file_size_mb * BYTES_PER_MB;
  if (file.sizeBytes !== undefined && file.sizeBytes > maxBytes) {
    return strings.importAudio.tooLarge(file.name, defaults.max_upload_file_size_mb);
  }
  return null;
}
