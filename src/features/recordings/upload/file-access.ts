import { File, UploadType } from 'expo-file-system';

import type { UploadTarget } from '@/shared/types/api';

import { UploadHttpError, type FileAccess } from './types';

const HTTP_OK_MIN = 200;
const HTTP_OK_MAX = 299;

/**
 * Native file access. Hashing and uploading are done by the native side of `expo-file-system`
 * (`File.digest` / `File.upload`), so the audio never has to be loaded into JS memory.
 */
export const fileAccess: FileAccess = {
  async size(uri) {
    return new File(uri).size;
  },

  sha256(uri) {
    return new File(uri).digest('SHA-256');
  },

  async put(uri, target: UploadTarget, { mime, onProgress, signal }) {
    const result = await new File(uri).upload(target.url, {
      httpMethod: target.method,
      uploadType: UploadType.BINARY_CONTENT,
      headers: target.headers,
      mimeType: mime,
      // Progress callbacks are only delivered while the JS runtime that started the task lives.
      sessionType: 'foreground',
      signal,
      onProgress: ({ bytesSent, totalBytes }) => {
        if (totalBytes > 0) onProgress?.(bytesSent / totalBytes);
      },
    });
    if (result.status < HTTP_OK_MIN || result.status > HTTP_OK_MAX) {
      throw new UploadHttpError(result.status);
    }
  },

  async remove(uri) {
    const file = new File(uri);
    if (file.exists) file.delete();
  },
};
