import { withRetry, type RetryOptions } from './retry';
import type {
  FileAccess,
  UploadApi,
  UploadCallbacks,
  UploadOutcome,
  UploadRequest,
} from './types';

export interface RecordingUploaderDeps {
  api: UploadApi;
  files: FileAccess;
  retry: Pick<RetryOptions, 'maxAttempts' | 'baseDelayMs' | 'maxDelayMs' | 'wait'>;
}

export type RecordingUploader = (
  request: UploadRequest,
  callbacks?: UploadCallbacks,
) => Promise<UploadOutcome>;

/**
 * Implements the 3-step upload flow of the API contract:
 *   1. `POST /recordings` (with size and SHA-256, used by the backend to de-duplicate),
 *   2. `PUT upload.url` with the raw file bytes,
 *   3. `POST /recordings/:id/upload-complete` (starts the processing pipeline).
 *
 * Every step is retried with exponential backoff. When the backend already holds the audio
 * (`upload === null`) steps 2 and 3 are skipped and the existing recording is returned.
 * Dependencies are injected so the flow can be tested without a device or a server.
 */
export function createRecordingUploader({ api, files, retry }: RecordingUploaderDeps): RecordingUploader {
  return async function uploadRecording(request, callbacks = {}) {
    const { onPhase, onProgress, onRetry, signal } = callbacks;
    const retryOptions: RetryOptions = { ...retry, onRetry, signal };

    onPhase?.('hashing');
    const sizeBytes = request.sizeBytes ?? (await files.size(request.localUri));
    const sha256 = request.sha256 ?? (await files.sha256(request.localUri));

    const created = await withRetry(
      () =>
        api.createRecording({
          title: request.title,
          recorded_at: request.recordedAt,
          device_id: request.deviceId,
          device_kind: request.deviceKind,
          device_path: request.devicePath,
          mime: request.mime,
          size_bytes: sizeBytes,
          sha256,
          calendar_event: request.calendarEvent ?? undefined,
        }),
      retryOptions,
    );

    const target = created.upload;
    if (!target) {
      return { recording: created.recording, alreadyExists: created.already_exists };
    }

    onPhase?.('uploading');
    await withRetry(() => {
      onProgress?.(0);
      return files.put(request.localUri, target, { mime: request.mime, onProgress, signal });
    }, retryOptions);

    onPhase?.('finishing');
    const recording = await withRetry(() => api.completeUpload(created.recording.id), retryOptions);
    return { recording, alreadyExists: created.already_exists };
  };
}
