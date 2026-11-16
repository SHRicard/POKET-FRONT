import { findMeetingForRecording } from '@/features/calendar';
import { api as rootApi } from '@/shared/api';
import { store } from '@/shared/store';

import { RECORDING_LIST_TAG, recordingsApi } from '../api/recordings-api';
import { UPLOAD_BASE_BACKOFF_MS, UPLOAD_MAX_ATTEMPTS, UPLOAD_MAX_BACKOFF_MS } from '../constants';
import { fileAccess } from './file-access';
import { createRecordingUploader } from './recording-uploader';
import type { UploadApi, UploadCallbacks, UploadOutcome, UploadRequest } from './types';

const uploadApi: UploadApi = {
  createRecording: (body) =>
    store.dispatch(recordingsApi.endpoints.createRecording.initiate(body)).unwrap(),
  completeUpload: async (recordingId) => {
    const { recording } = await store
      .dispatch(recordingsApi.endpoints.completeUpload.initiate(recordingId))
      .unwrap();
    return recording;
  },
};

const uploader = createRecordingUploader({
  api: uploadApi,
  files: fileAccess,
  retry: {
    maxAttempts: UPLOAD_MAX_ATTEMPTS,
    baseDelayMs: UPLOAD_BASE_BACKOFF_MS,
    maxDelayMs: UPLOAD_MAX_BACKOFF_MS,
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  },
});

/**
 * Uploads a local audio file to the backend (shared by import, phone mic and device sync).
 * The meeting of the phone calendar at that time, if the user turned the link on, travels with it.
 * Resolves once the backend confirmed the upload.
 */
export async function uploadRecordingFile(
  request: UploadRequest,
  callbacks?: UploadCallbacks,
): Promise<UploadOutcome> {
  const calendarEvent =
    request.calendarEvent === undefined ? await findMeetingForRecording(request.recordedAt) : request.calendarEvent;
  const outcome = await uploader({ ...request, calendarEvent }, callbacks);
  // `upload-complete` already refreshes the list; an "already exists" answer does not.
  if (outcome.alreadyExists) store.dispatch(rootApi.util.invalidateTags([RECORDING_LIST_TAG]));
  return outcome;
}

export function deleteLocalFile(uri: string): Promise<void> {
  return fileAccess.remove(uri);
}
