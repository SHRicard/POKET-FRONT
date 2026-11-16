import { Bluetooth, FlaskConical } from '@/shared/icons';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { AdapterConfig, ScannedRecorder } from '@/devices';
import { strings } from '@/shared/strings';
import { Spacing, useTheme } from '@/shared/theme';
import { Button, ListRow, Sheet, ThemedText } from '@/shared/ui';

import { useBleScan } from '../hooks/use-ble-scan';
import { bleAdapterConfig } from '../model/adapter-config';

interface AddDeviceSheetProps {
  visible: boolean;
  /** Called with the adapter to connect and link; the sheet closes itself first. */
  onPick: (config: AdapterConfig, name?: string | null) => void;
  onClose: () => void;
}

function scannedSubtitle(device: ScannedRecorder): string | undefined {
  return device.rssi === null ? undefined : strings.device.signal(device.rssi);
}

function BleScanList({ onPick }: { onPick: (device: ScannedRecorder) => void }) {
  const theme = useTheme();
  const scan = useBleScan();

  return (
    <View style={styles.scan}>
      {scan.isScanning ? (
        <View style={styles.scanning}>
          <ActivityIndicator color={theme.accent} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.scanningText}>
            {strings.device.scanning}
          </ThemedText>
          <Button label={strings.device.stopScan} variant="ghost" compact onPress={scan.stop} />
        </View>
      ) : (
        <ListRow
          title={strings.device.addBle}
          subtitle={strings.device.addBleHint}
          icon={Bluetooth}
          onPress={scan.start}
        />
      )}
      {scan.errorMessage && (
        <ThemedText type="small" themeColor="danger" accessibilityLiveRegion="polite">
          {scan.errorMessage}
        </ThemedText>
      )}
      {scan.isScanning && scan.devices.length === 0 && (
        <ThemedText type="small" themeColor="textSecondary">
          {strings.device.scanEmpty}
        </ThemedText>
      )}
      {scan.devices.map((device) => (
        <ListRow
          key={device.id}
          title={device.name ?? strings.device.unnamedDevice}
          subtitle={scannedSubtitle(device)}
          icon={Bluetooth}
          onPress={() => {
            scan.stop();
            onPick(device);
          }}
        />
      ))}
    </View>
  );
}

/** "Añadir dispositivo": the demo simulator or a recorder found by scanning Bluetooth. */
export function AddDeviceSheet({ visible, onPick, onClose }: AddDeviceSheetProps) {
  const [sheetKey, setSheetKey] = useState(0);

  const pick = (config: AdapterConfig, name?: string | null) => {
    onClose();
    // Remounts the scan list next time, so it starts from a clean state.
    setSheetKey((current) => current + 1);
    onPick(config, name);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={strings.device.addDevice}>
      <ListRow
        title={strings.device.addSimulator}
        subtitle={strings.device.addSimulatorHint}
        icon={FlaskConical}
        onPress={() => pick({ kind: 'simulator' })}
      />
      {/* Mounted only while open: unmounting stops any scan in progress. */}
      {visible && (
        <BleScanList key={sheetKey} onPick={(device) => pick(bleAdapterConfig(device.id), device.name)} />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scan: { gap: Spacing.two },
  scanning: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three },
  scanningText: { flex: 1 },
});
