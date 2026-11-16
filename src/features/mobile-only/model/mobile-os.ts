export type MobileOs = 'android' | 'ios';

/** iPadOS reports a desktop Mac user agent; only its touch screen tells it apart. */
const MIN_IPAD_TOUCH_POINTS = 2;

/**
 * Phone / tablet system of the browser showing the web page, or `null` on a computer. Decides
 * which download button to offer and whether "Open the app" makes sense.
 */
export function detectMobileOs(userAgent: string, maxTouchPoints = 0): MobileOs | null {
  if (/android/i.test(userAgent)) return 'android';
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'ios';
  if (/macintosh/i.test(userAgent) && maxTouchPoints >= MIN_IPAD_TOUCH_POINTS) return 'ios';
  return null;
}
