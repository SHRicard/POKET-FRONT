import { describe, expect, it } from '@jest/globals';

import { detectMobileOs } from './mobile-os';

const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const MAC_SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const WINDOWS_CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

describe('detectMobileOs', () => {
  it('recognizes Android phones', () => {
    expect(detectMobileOs(ANDROID_CHROME)).toBe('android');
  });

  it('recognizes iPhones', () => {
    expect(detectMobileOs(IPHONE_SAFARI)).toBe('ios');
  });

  it('recognizes iPads that report a desktop Mac user agent by their touch screen', () => {
    expect(detectMobileOs(MAC_SAFARI, 5)).toBe('ios');
  });

  it('returns null on computers', () => {
    expect(detectMobileOs(MAC_SAFARI, 0)).toBeNull();
    expect(detectMobileOs(WINDOWS_CHROME)).toBeNull();
  });
});
