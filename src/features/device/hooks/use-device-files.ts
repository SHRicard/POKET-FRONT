import { useEffect, useState } from 'react';

import { devicePathOf, errorMessage, type DeviceFile } from '@/devices';
import { reportError } from '@/shared/lib/report-error';

import { useGetUploadedPathsQuery } from '../api/devices-api';
import { listDeviceFiles, listDeviceFolders, listImportedEntries } from '../services/device-session';

/** Where a device file stands in the import pipeline. */
export type DeviceFileState = 'on_device' | 'imported' | 'in_cloud';

interface DeviceFolder {
  name: string;
  files: DeviceFile[];
}

interface DeviceFilesSnapshot {
  folders: DeviceFolder[];
  importedPaths: string[];
}

interface LoadResult {
  /** Key of the request this result answers. */
  key: string | null;
  snapshot: DeviceFilesSnapshot | null;
  error: string | null;
}

const INITIAL_RESULT: LoadResult = { key: null, snapshot: null, error: null };

async function loadSnapshot(): Promise<DeviceFilesSnapshot> {
  const folderNames = await listDeviceFolders();
  const folders: DeviceFolder[] = [];
  // Sequential on purpose: the device answers one command at a time.
  for (const name of folderNames) {
    folders.push({ name, files: await listDeviceFiles(name) });
  }
  const imported = await listImportedEntries();
  return { folders, importedPaths: imported.map((entry) => entry.device_path) };
}

/**
 * Day folders and files of the connected device, with the state of each file. Reloads when
 * `reloadToken` changes (e.g. after a sync or after the device finishes a recording).
 */
export function useDeviceFiles(deviceId: string, reloadToken: unknown) {
  const { data: uploadedPaths = [] } = useGetUploadedPathsQuery(deviceId);
  const [manualReloads, setManualReloads] = useState(0);
  const [result, setResult] = useState<LoadResult>(INITIAL_RESULT);
  // Identifies the load that should be on screen; a result with another key is stale.
  const requestKey = [deviceId, String(reloadToken), manualReloads].join('|');

  useEffect(() => {
    let isCurrent = true;
    loadSnapshot()
      .then((snapshot) => {
        if (isCurrent) setResult({ key: requestKey, snapshot, error: null });
      })
      .catch((loadError: unknown) => {
        reportError('device.files', loadError);
        // Keep showing the previous listing next to the error.
        if (isCurrent) {
          setResult((previous) => ({ ...previous, key: requestKey, error: errorMessage(loadError) }));
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [requestKey]);

  const { snapshot, error } = result;
  const isLoading = result.key !== requestKey;

  const stateOf = (file: DeviceFile): DeviceFileState => {
    const path = devicePathOf(file);
    if (uploadedPaths.includes(path)) return 'in_cloud';
    return snapshot?.importedPaths.includes(path) ? 'imported' : 'on_device';
  };

  return {
    folders: snapshot?.folders ?? [],
    isLoading,
    error,
    stateOf,
    reload: () => setManualReloads((count) => count + 1),
  };
}
