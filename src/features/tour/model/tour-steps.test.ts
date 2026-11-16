import { describe, expect, it } from '@jest/globals';

import { getTourSteps, pageAtOffset } from './tour-steps';

describe('tour steps', () => {
  it('goes from the welcome page to Ajustes, with every page written', () => {
    const steps = getTourSteps();
    expect(steps.map((step) => step.key)).toEqual([
      'welcome',
      'capture',
      'recordings',
      'recording',
      'tasks',
      'ask',
      'connect',
      'assistants',
      'settings',
    ]);
    for (const step of steps) {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.body.length).toBeGreaterThan(0);
    }
  });
});

describe('pageAtOffset', () => {
  it('rounds to the nearest page', () => {
    expect(pageAtOffset(0, 400, 4)).toBe(0);
    expect(pageAtOffset(590, 400, 4)).toBe(1);
    expect(pageAtOffset(610, 400, 4)).toBe(2);
  });

  it('clamps overscroll and handles an unknown width', () => {
    expect(pageAtOffset(-50, 400, 4)).toBe(0);
    expect(pageAtOffset(5000, 400, 4)).toBe(3);
    expect(pageAtOffset(100, 0, 4)).toBe(0);
  });
});
