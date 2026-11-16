import { memo } from 'react';

import { Bot, Unplug } from '@/shared/icons';
import { formatDateTime } from '@/shared/lib/format';
import { strings } from '@/shared/strings';
import { Button, ListRow } from '@/shared/ui';
import type { AiConnection } from '@/shared/types/api';

interface ConnectionRowProps {
  connection: AiConnection;
  onDisconnect: (connection: AiConnection) => void;
}

/** One connected assistant, with when it was connected / last used and a disconnect button. */
export const ConnectionRow = memo(function ConnectionRow({ connection, onDisconnect }: ConnectionRowProps) {
  const subtitle = connection.last_used_at
    ? strings.aiConnections.lastUsed(formatDateTime(connection.last_used_at))
    : strings.aiConnections.connectedOn(formatDateTime(connection.created_at));
  return (
    <ListRow
      icon={Bot}
      title={connection.client_name}
      subtitle={subtitle}
      right={
        <Button
          label={strings.aiConnections.disconnect}
          accessibilityLabel={strings.aiConnections.disconnectLabel(connection.client_name)}
          icon={Unplug}
          variant="danger"
          compact
          onPress={() => onDisconnect(connection)}
        />
      }
    />
  );
});
