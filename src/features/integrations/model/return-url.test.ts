import { describe, expect, it } from '@jest/globals';

import { parseConnectStatus } from './return-url';

describe('parseConnectStatus', () => {
  it('reads the status the backend sends back', () => {
    expect(parseConnectStatus('useteampocket://integrations?provider=notion&status=connected')).toBe('connected');
    expect(parseConnectStatus('useteampocket://integrations?provider=notion&status=denied')).toBe('denied');
  });

  it('treats a missing or unknown status as a closed browser', () => {
    expect(parseConnectStatus(null)).toBe('dismissed');
    expect(parseConnectStatus('useteampocket://integrations?status=hacked')).toBe('dismissed');
  });
});
