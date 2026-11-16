import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';

import { notify } from '@/shared/lib/confirm';
import { reportError } from '@/shared/lib/report-error';
import { strings } from '@/shared/strings';

import { useGetAppDefaultsQuery } from '../api/recordings-api';
import { IMPORT_PICKER_MIME_TYPES } from '../constants';
import {
  FALLBACK_APP_DEFAULTS,
  mimeForAudioFile,
  titleFromFileName,
  validateAudioFile,
} from '../model/audio-file';
import { startUploadJob } from '../upload/upload-jobs';

/**
 * "Importar audio": opens the system picker (multiple selection), validates extension and size
 * against `/app-defaults` and starts one upload job per accepted file.
 */
export function useImportAudio() {
  const { data: appDefaults = FALLBACK_APP_DEFAULTS } = useGetAppDefaultsQuery();
  const [isPicking, setPicking] = useState(false);

  const importAudio = async () => {
    if (isPicking) return;
    setPicking(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: IMPORT_PICKER_MIME_TYPES,
        multiple: true,
        // Copies the files into the app cache so they can be hashed and uploaded natively.
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;

      const rejections: string[] = [];
      for (const asset of result.assets) {
        const rejection = validateAudioFile({ name: asset.name, sizeBytes: asset.size }, appDefaults);
        if (rejection) {
          rejections.push(rejection);
          continue;
        }
        const title = titleFromFileName(asset.name);
        void startUploadJob(title, {
          localUri: asset.uri,
          title,
          recordedAt: new Date(asset.lastModified || Date.now()).toISOString(),
          deviceKind: 'import',
          mime: mimeForAudioFile(asset.name, asset.mimeType),
          sizeBytes: asset.size,
        });
      }
      if (rejections.length > 0) notify(strings.importAudio.rejectedTitle, rejections.join('\n'));
    } catch (error) {
      reportError('recordings.import', error);
      notify(strings.importAudio.pickFailed);
    } finally {
      setPicking(false);
    }
  };

  return { importAudio: () => void importAudio(), isPicking };
}
