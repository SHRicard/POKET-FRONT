import { Directory, File, Paths } from 'expo-file-system';

import { DEVICE_AUDIO_ROOT_DIR } from './constants';
import { sanitizePathSegments, type FileStore } from './file-store';

/**
 * `FileStore` backed by the object-based `expo-file-system` API (SDK 54+: `File`, `Directory`,
 * `Paths`). Files live under `<documents>/device-recordings/...` so they survive until uploaded.
 *
 * Keep this module out of the simulator/test import graph: it loads a native module.
 *
 * @public Loaded with a lazy `require` in `registry.ts`, which knip cannot follow.
 */
export function createExpoFileStore(rootDirName: string = DEVICE_AUDIO_ROOT_DIR): FileStore {
  return {
    async write(pathSegments, bytes) {
      const safe = sanitizePathSegments(pathSegments);
      const fileName = safe[safe.length - 1];
      const directory = new Directory(Paths.document, rootDirName, ...safe.slice(0, -1));
      directory.create({ intermediates: true, idempotent: true });
      const file = new File(directory, fileName);
      file.create({ overwrite: true });
      await file.write(bytes);
      return file.uri;
    },

    async readHead(uri, length) {
      const handle = new File(uri).open();
      try {
        return await handle.readBytes(length);
      } finally {
        handle.close();
      }
    },

    async remove(uri) {
      const file = new File(uri);
      if (file.exists) file.delete();
    },
  };
}
