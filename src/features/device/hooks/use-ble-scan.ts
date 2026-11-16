import { useEffect, useRef, useState } from 'react';

import { requestBlePermissions, scanForRecorders, type ScannedRecorder } from '@/devices';
import { reportError } from '@/shared/lib/report-error';
import { strings } from '@/shared/strings';

/**
 * BLE scan for recorders: asks for the runtime permissions, collects the devices found
 * (de-duplicated by id, since the same device is reported on every RSSI update) and stops
 * scanning when the component unmounts.
 */
export function useBleScan() {
  const [devices, setDevices] = useState<ScannedRecorder[]>([]);
  const [isScanning, setScanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  const stop = () => {
    stopRef.current?.();
    stopRef.current = null;
    setScanning(false);
  };

  useEffect(() => () => stopRef.current?.(), []);

  const upsert = (found: ScannedRecorder) => {
    setDevices((current) => {
      const index = current.findIndex((device) => device.id === found.id);
      if (index === -1) return [...current, found];
      const next = [...current];
      next[index] = found;
      return next;
    });
  };

  const start = async () => {
    if (stopRef.current) return;
    setErrorMessage(null);
    setDevices([]);
    try {
      const granted = await requestBlePermissions();
      if (!granted) {
        setErrorMessage(strings.device.blePermissionDenied);
        return;
      }
      // Throws synchronously when the native BLE module is missing (Expo Go).
      stopRef.current = scanForRecorders(upsert, {
        onError: (error) => {
          reportError('device.scan', error);
          setErrorMessage(error.message);
          stop();
        },
      });
      setScanning(true);
    } catch (error) {
      reportError('device.scan', error);
      setErrorMessage(strings.device.bleUnavailable);
    }
  };

  return { devices, isScanning, errorMessage, start: () => void start(), stop };
}
