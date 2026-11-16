import { openAuthSessionAsync } from 'expo-web-browser';

import { INTEGRATIONS_RETURN_URL, parseConnectStatus, type ConnectStatus } from '../model/return-url';

/** Opens the provider's consent page in an in-app browser that closes on the way back. */
export async function openConsentPage(url: string): Promise<ConnectStatus> {
  const result = await openAuthSessionAsync(url, INTEGRATIONS_RETURN_URL);
  return result.type === 'success' ? parseConnectStatus(result.url) : 'dismissed';
}
