import { describe, expect, it } from '@jest/globals';

import { getGuideSteps } from './guide-steps';

describe('guide steps', () => {
  it('goes tab by tab, each step written and pointing at one element', () => {
    const steps = getGuideSteps();
    expect(steps.map((step) => step.route)).toEqual([
      ...Array<string>(5).fill('/'),
      ...Array<string>(3).fill('/tasks'),
      ...Array<string>(3).fill('/ask'),
      ...Array<string>(7).fill('/settings'),
    ]);
    expect(new Set(steps.map((step) => step.target)).size).toBe(steps.length);
    for (const step of steps) {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.body.length).toBeGreaterThan(0);
    }
  });
});
