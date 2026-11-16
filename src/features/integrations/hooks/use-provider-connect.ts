import { useState } from 'react';

import { getErrorMessage } from '@/shared/api';
import { notify } from '@/shared/lib/confirm';
import { reportError } from '@/shared/lib/report-error';
import { strings } from '@/shared/strings';

import type { ConnectStatus } from '../model/return-url';
import { openConsentPage } from '../services/open-consent';

/** The RTK Query trigger that asks the backend for the provider's consent page. */
type StartConnection = () => Promise<{ data?: { url: string }; error?: unknown }>;

const getFailureMessages = (name: string): Partial<Record<ConnectStatus, string>> => ({
  denied: strings.integrations.connectDenied(name),
  expired: strings.integrations.connectExpired,
  failed: strings.integrations.connectFailed(name),
});

/**
 * A provider's consent flow (Notion, Google Drive): asks the backend for the consent page,
 * opens it in an in-app browser and reports how it ended ("dismissed" when the browser was closed).
 */
export function useProviderConnect(
  providerName: string,
  startConnection: StartConnection,
  onFinished: (status: ConnectStatus) => void,
) {
  const [isConnecting, setConnecting] = useState(false);

  const connect = async () => {
    setConnecting(true);
    try {
      const started = await startConnection();
      if (!started.data) {
        notify(strings.integrations.connectFailed(providerName), getErrorMessage(started.error));
        return;
      }
      const status = await openConsentPage(started.data.url);
      const failure = getFailureMessages(providerName)[status];
      if (failure) notify(failure);
      onFinished(status);
    } catch (error) {
      reportError('integrations.connect', error);
      notify(strings.integrations.connectFailed(providerName));
    } finally {
      setConnecting(false);
    }
  };

  return { connect, isConnecting };
}
