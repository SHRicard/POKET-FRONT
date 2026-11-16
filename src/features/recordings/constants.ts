export const RECORDINGS_PAGE_SIZE = 20;
export const SEARCH_DEBOUNCE_MS = 350;
/** Fraction of the list height from the end at which the next page is requested. */
export const LIST_END_REACHED_THRESHOLD = 0.4;

export const TAG_MAX_LENGTH = 32;

/** Used until `/app-defaults` answers (or when it cannot be reached). */
export const FALLBACK_MAX_UPLOAD_MB = 500;
export const FALLBACK_AUDIO_EXTENSIONS = ['mp3', 'wav', 'm4a', 'mp4', 'ogg', 'opus', 'webm', 'flac', 'aac'];

export const UPLOAD_MAX_ATTEMPTS = 4;
export const UPLOAD_BASE_BACKOFF_MS = 1000;
export const UPLOAD_MAX_BACKOFF_MS = 15000;
/** Redux progress updates are throttled so long uploads do not re-render on every chunk. */
export const UPLOAD_PROGRESS_STEP = 0.02;

export const MIC_STATE_POLL_INTERVAL_MS = 500;

/** MIME types offered to the system file picker; the extension is validated afterwards. */
export const IMPORT_PICKER_MIME_TYPES = ['audio/*', 'video/mp4', 'video/webm', 'application/ogg'];
