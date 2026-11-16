import { describe, expect, it, jest } from '@jest/globals';

import type { CreateRecordingResponse, Recording } from '@/shared/types/api';

import { createRecordingUploader } from './recording-uploader';
import { backoffDelay, isRetryableError } from './retry';
import { UploadHttpError, type FileAccess, type UploadApi, type UploadRequest } from './types';

const RECORDING = { id: 'rec-1', title: 'Demo' } as Recording;
const TARGET = { url: 'https://storage.test/put', method: 'PUT', headers: { 'x-token': 't' } } as const;

const REQUEST: UploadRequest = {
  localUri: 'file:///audio.mp3',
  recordedAt: '2026-11-14T09:30:00.000Z',
  deviceKind: 'import',
  mime: 'audio/mpeg',
};

function createResponse(overrides: Partial<CreateRecordingResponse> = {}): CreateRecordingResponse {
  return { recording: RECORDING, upload: TARGET, already_exists: false, ...overrides };
}

function setup(options: { created?: CreateRecordingResponse; putFailures?: unknown[] } = {}) {
  const putFailures = [...(options.putFailures ?? [])];
  const api: jest.Mocked<UploadApi> = {
    createRecording: jest.fn(async () => options.created ?? createResponse()),
    completeUpload: jest.fn(async () => RECORDING),
  };
  const files: jest.Mocked<FileAccess> = {
    size: jest.fn(async () => 1234),
    sha256: jest.fn(async () => 'abc123'),
    put: jest.fn(async () => {
      const failure = putFailures.shift();
      if (failure) throw failure;
    }),
    remove: jest.fn(async () => undefined),
  };
  const wait = jest.fn(async (_ms: number) => undefined);
  const upload = createRecordingUploader({
    api,
    files,
    retry: { maxAttempts: 3, baseDelayMs: 10, maxDelayMs: 100, wait },
  });
  return { api, files, wait, upload };
}

describe('createRecordingUploader', () => {
  it('runs the 3-step flow: create, PUT the file, complete', async () => {
    const { api, files, upload } = setup();
    const phases: string[] = [];

    const outcome = await upload(REQUEST, { onPhase: (phase) => phases.push(phase) });

    expect(api.createRecording).toHaveBeenCalledWith({
      title: undefined,
      recorded_at: REQUEST.recordedAt,
      device_id: undefined,
      device_kind: 'import',
      device_path: undefined,
      mime: 'audio/mpeg',
      size_bytes: 1234,
      sha256: 'abc123',
    });
    expect(files.put).toHaveBeenCalledWith(REQUEST.localUri, TARGET, expect.objectContaining({ mime: 'audio/mpeg' }));
    expect(api.completeUpload).toHaveBeenCalledWith('rec-1');
    expect(phases).toEqual(['hashing', 'uploading', 'finishing']);
    expect(outcome).toEqual({ recording: RECORDING, alreadyExists: false });
  });

  it('skips the transfer when the backend already holds the audio', async () => {
    const { api, files, upload } = setup({ created: createResponse({ upload: null, already_exists: true }) });

    const outcome = await upload(REQUEST);

    expect(files.put).not.toHaveBeenCalled();
    expect(api.completeUpload).not.toHaveBeenCalled();
    expect(outcome.alreadyExists).toBe(true);
  });

  it('uses the size and hash supplied by the caller instead of reading the file', async () => {
    const { api, files, upload } = setup();

    await upload({ ...REQUEST, sizeBytes: 99, sha256: 'given' });

    expect(files.size).not.toHaveBeenCalled();
    expect(files.sha256).not.toHaveBeenCalled();
    expect(api.createRecording).toHaveBeenCalledWith(expect.objectContaining({ size_bytes: 99, sha256: 'given' }));
  });

  it('retries a failed transfer with backoff and reports the attempt', async () => {
    const { files, wait, upload } = setup({ putFailures: [new UploadHttpError(503), new Error('socket closed')] });
    const attempts: number[] = [];

    await upload(REQUEST, { onRetry: (attempt) => attempts.push(attempt) });

    expect(files.put).toHaveBeenCalledTimes(3);
    expect(wait).toHaveBeenCalledTimes(2);
    expect(attempts).toEqual([2, 3]);
  });

  it('gives up immediately on a non-retryable error', async () => {
    const { files, upload, api } = setup({ putFailures: [new UploadHttpError(403)] });

    await expect(upload(REQUEST)).rejects.toThrow(UploadHttpError);
    expect(files.put).toHaveBeenCalledTimes(1);
    expect(api.completeUpload).not.toHaveBeenCalled();
  });

  it('fails after the maximum number of attempts', async () => {
    const failures = [new UploadHttpError(500), new UploadHttpError(500), new UploadHttpError(500)];
    const { files, upload } = setup({ putFailures: failures });

    await expect(upload(REQUEST)).rejects.toThrow(UploadHttpError);
    expect(files.put).toHaveBeenCalledTimes(3);
  });
});

describe('retry helpers', () => {
  it('classifies errors', () => {
    expect(isRetryableError(new UploadHttpError(500))).toBe(true);
    expect(isRetryableError(new UploadHttpError(429))).toBe(true);
    expect(isRetryableError(new UploadHttpError(404))).toBe(false);
    expect(isRetryableError({ status: 0, code: 'network_error', message: 'offline' })).toBe(true);
    expect(isRetryableError({ status: 413, code: 'file_too_large', message: 'too big' })).toBe(false);
    const abort = new Error('aborted');
    abort.name = 'AbortError';
    expect(isRetryableError(abort)).toBe(false);
  });

  it('grows exponentially up to the cap', () => {
    const options = { baseDelayMs: 1000, maxDelayMs: 5000, random: () => 0 };
    expect([1, 2, 3, 4, 5].map((attempt) => backoffDelay(attempt, options))).toEqual([
      1000, 2000, 4000, 5000, 5000,
    ]);
  });
});
