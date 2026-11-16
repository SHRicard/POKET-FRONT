import { describe, expect, it } from '@jest/globals';

import { holeAround, maskPath, placeBubble } from './bubble-layout';

const screen = { width: 400, height: 800 };
const metrics = { gap: 12, margin: 16, arrowSize: 14, cornerInset: 20 };

describe('holeAround', () => {
  it('can grow more above the element (the raised tab bubble)', () => {
    expect(holeAround({ x: 100, y: 700, width: 100, height: 58 }, screen, 4, 14)).toEqual({
      x: 96,
      y: 682,
      width: 108,
      height: 80,
    });
  });

  it('grows the element by the padding and keeps it on screen', () => {
    expect(holeAround({ x: 10, y: 100, width: 50, height: 40 }, screen, 6)).toEqual({
      x: 4,
      y: 94,
      width: 62,
      height: 52,
    });
    expect(holeAround({ x: 0, y: 760, width: 400, height: 40 }, screen, 6)).toEqual({
      x: 0,
      y: 754,
      width: 400,
      height: 46,
    });
  });
});

describe('maskPath', () => {
  it('is only the dimmed screen without a hole', () => {
    expect(maskPath(screen, null, 12)).toBe('M0 0H400V800H0Z');
  });

  it('adds a rounded hole, the radius capped by its size', () => {
    const path = maskPath(screen, { x: 10, y: 20, width: 100, height: 10 }, 12);
    expect(path.startsWith('M0 0H400V800H0ZM15 20H105A5 5 0 0 1 110 25')).toBe(true);
    expect(path.endsWith('Z')).toBe(true);
  });
});

describe('placeBubble', () => {
  it('goes below an element in the top half', () => {
    expect(placeBubble({ x: 16, y: 100, width: 368, height: 48 }, screen, metrics)).toEqual({
      side: 'below',
      offset: 160,
      arrowLeft: 177,
    });
  });

  it('goes above an element in the bottom half, the arrow clamped off the corners', () => {
    expect(placeBubble({ x: 340, y: 740, width: 60, height: 60 }, screen, metrics)).toEqual({
      side: 'above',
      offset: 72,
      arrowLeft: 334,
    });
  });
});
