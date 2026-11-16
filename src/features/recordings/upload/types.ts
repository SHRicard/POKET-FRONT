import type {
  RecordingCalendarEvent,
  CreateRecordingRequest,
  CreateRecordingResponse,
  DeviceKind,
  Recording,
  UploadTarget,
} from '@/shared/types/api';

/** Everything needed to upload one local audio file (serializable, so it can be retried later). */
export interface UploadRequest {
  localUri: string;
  title?: string;
  /** ISO-8601 timestamp of when the audio was recorded. */
  recordedAt: string;
  deviceId?: string;
  deviceKind: DeviceKind;
  devicePath?: string;
  mime: string;
  /** Computed from the file when omitted. */
  sizeBytes?: number;
  /** Computed from the file when omitted. */
  sha256?: string;
  /**
   * Meeting the recording was made in. Looked up in the phone calendar when omitted;
   * `null` means "already looked up, there is none".
   */
  calendarEvent?: RecordingCalendarEvent | null;
}

export type UploadPhase = 'hashing' | 'uploading' | 'finishing';

export interface UploadCallbacks {
  onPhase?: (phase: UploadPhase) => void;
  /** 0..1 progress of the file transfer. */
  onProgress?: (fraction: number) => void;
  /** Called before each retry with the number of the attempt about to start (2, 3...). */
  onRetry?: (attempt: number) => void;
  signal?: AbortSignal;
}

export interface UploadOutcome {
  recording: Recording;
  /** The backend already had this audio (same device path or same SHA-256). */
  alreadyExists: boolean;
}

interface PutOptions {
  mime: string;
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

/** Local file operations the uploader needs. */
export interface FileAccess {
  size(uri: string): Promise<number>;
  /** Lower-case hex SHA-256 of the file. */
  sha256(uri: string): Promise<string>;
  /** Streams the raw file bytes to the pre-signed target. */
  put(uri: string, target: UploadTarget, options: PutOptions): Promise<void>;
  remove(uri: string): Promise<void>;
}

/** Backend calls of the 3-step upload flow. */
export interface UploadApi {
  createRecording(body: CreateRecordingRequest): Promise<CreateRecordingResponse>;
  completeUpload(recordingId: string): Promise<Recording>;
}

/** The storage endpoint answered with a non-2xx status. */
export class UploadHttpError extends Error {
  constructor(readonly status: number) {
    super(`Upload failed with HTTP status ${status}`);
    this.name = 'UploadHttpError';
  }
}
