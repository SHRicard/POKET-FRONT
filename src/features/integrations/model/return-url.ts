/** Deep link the backend sends the browser to after Notion's consent page (app scheme). */
export const INTEGRATIONS_RETURN_URL = 'useteampocket://integrations';

export type ConnectStatus = 'connected' | 'denied' | 'expired' | 'failed' | 'dismissed';

const STATUSES: readonly ConnectStatus[] = ['connected', 'denied', 'expired', 'failed'];

/** Reads `status` from the return URL; anything else means the user closed the browser. */
export function parseConnectStatus(url: string | null): ConnectStatus {
  if (!url) return 'dismissed';
  const match = /[?&]status=([a-z]+)/.exec(url);
  const status = match?.[1];
  return STATUSES.find((candidate) => candidate === status) ?? 'dismissed';
}
