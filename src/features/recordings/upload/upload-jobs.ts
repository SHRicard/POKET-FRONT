import * as Crypto from 'expo-crypto';

import { getErrorMessage } from '@/shared/api';
import { reportError } from '@/shared/lib/report-error';
import { store } from '@/shared/store';

import { UPLOAD_PROGRESS_STEP } from '../constants';
import type { UploadRequest } from './types';
import { deleteLocalFile, uploadRecordingFile } from './upload-recording';
import { jobRemoved, jobStarted, jobUpdated, selectUploadJobs } from './uploads-slice';

async function discardLocalFile(uri: string): Promise<void> {
  try {
    await deleteLocalFile(uri);
  } catch (error) {
    reportError('uploads.cleanup', error);
  }
}

async function runJob(id: string, title: string, request: UploadRequest): Promise<void> {
  const { dispatch } = store;
  dispatch(jobStarted({ id, title, request }));
  let lastReportedProgress = 0;

  try {
    await uploadRecordingFile(request, {
      onPhase: (phase) => dispatch(jobUpdated({ id, changes: { phase } })),
      onRetry: (attempt) => dispatch(jobUpdated({ id, changes: { attempt, progress: 0 } })),
      onProgress: (progress) => {
        const movedEnough = Math.abs(progress - lastReportedProgress) >= UPLOAD_PROGRESS_STEP;
        if (!movedEnough && progress < 1) return;
        lastReportedProgress = progress;
        dispatch(jobUpdated({ id, changes: { progress } }));
      },
    });
    dispatch(jobRemoved(id));
    // The local copy (picker cache / mic recording) is no longer needed once it is in the cloud.
    await discardLocalFile(request.localUri);
  } catch (error) {
    reportError('uploads.job', error);
    dispatch(jobUpdated({ id, changes: { phase: 'failed', errorMessage: getErrorMessage(error) } }));
  }
}

/**
 * Starts uploading a local file as a visible job (shown in the recordings screen).
 * Never rejects: failures are stored in the job so the user can retry or dismiss it.
 */
export function startUploadJob(title: string, request: UploadRequest): Promise<void> {
  return runJob(Crypto.randomUUID(), title, request);
}

export function retryUploadJob(jobId: string): Promise<void> {
  const job = selectUploadJobs(store.getState()).find((candidate) => candidate.id === jobId);
  return job ? runJob(job.id, job.title, job.request) : Promise.resolve();
}

/** Removes a failed job and its local file. */
export async function dismissUploadJob(jobId: string): Promise<void> {
  const job = selectUploadJobs(store.getState()).find((candidate) => candidate.id === jobId);
  if (!job) return;
  store.dispatch(jobRemoved(jobId));
  await discardLocalFile(job.request.localUri);
}
