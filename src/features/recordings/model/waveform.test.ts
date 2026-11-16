import { describe, expect, it } from '@jest/globals';

import { decorativeWaveform } from './waveform';

describe('decorativeWaveform', () => {
  it('returns the requested number of bars within range', () => {
    const bars = decorativeWaveform('rec-1', 40);
    expect(bars).toHaveLength(40);
    for (const bar of bars) {
      expect(bar).toBeGreaterThan(0);
      expect(bar).toBeLessThanOrEqual(1);
    }
  });

  it('is stable for the same id and differs between ids', () => {
    expect(decorativeWaveform('rec-1', 30)).toEqual(decorativeWaveform('rec-1', 30));
    expect(decorativeWaveform('rec-1', 30)).not.toEqual(decorativeWaveform('rec-2', 30));
  });

  it('returns no bars for a zero count', () => {
    expect(decorativeWaveform('rec-1', 0)).toEqual([]);
  });
});
