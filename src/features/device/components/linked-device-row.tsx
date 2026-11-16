import { StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { Button, Card, Chip, ThemedText } from '@/shared/ui';
import type { Device } from '@/shared/types/api';

import { adapterConfigFor, isSimulatorDevice } from '../model/adapter-config';
import type { ConnectionPhase } from '../model/connection-slice';

interface LinkedDeviceRowProps {
  device: Device;
  /** Connection phase of this device (`disconnected` unless it is the active one). */
  phase: ConnectionPhase;
  onConnect: (device: Device) => void;
  onUnlink: (device: Device) => void;
}

function kindLabel(device: Device): string {
  return isSimulatorDevice(device) ? strings.device.kinds.simulator : strings.device.kinds[device.kind];
}

export function LinkedDeviceRow({ device, phase, onConnect, onUnlink }: LinkedDeviceRowProps) {
  const isConnected = phase === 'connected';
  // Without a known adapter configuration the device must be added (scanned) again.
  const canConnect = adapterConfigFor(device) !== null;
  const details = device.model ? `${kindLabel(device)} · ${device.model}` : kindLabel(device);

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.texts}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {device.name}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {details}
          </ThemedText>
        </View>
        <Chip
          label={isConnected ? strings.device.connected : strings.device.disconnected}
          tone={isConnected ? 'success' : 'neutral'}
        />
      </View>
      <View style={styles.actions}>
        {!isConnected && canConnect && (
          <Button
            label={phase === 'connecting' ? strings.device.connecting : strings.device.connect}
            variant="secondary"
            compact
            loading={phase === 'connecting'}
            onPress={() => onConnect(device)}
          />
        )}
        <Button label={strings.device.unlink} variant="ghost" compact onPress={() => onUnlink(device)} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  texts: { flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
