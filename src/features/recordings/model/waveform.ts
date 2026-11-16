/** Minimum bar height (0–1) so silent-looking bars stay visible. */
const MIN_BAR = 0.18;

/** 32-bit FNV-1a hash of a string: a stable seed per recording. */
function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Decorative waveform: `count` bar heights in [MIN_BAR, 1], always the same for the same id.
 * It is not derived from the audio (the backend does not provide peaks); a sine envelope makes
 * it look like speech that starts and ends softly.
 */
export function decorativeWaveform(id: string, count: number): number[] {
  let seed = hashString(id) || 1;
  const next = () => {
    // xorshift32
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 0xffffffff;
  };
  return Array.from({ length: count }, (_, index) => {
    const envelope = 0.4 + 0.6 * Math.sin(((index + 0.5) / count) * Math.PI);
    const height = (0.35 + 0.65 * next()) * envelope;
    return Math.min(1, Math.max(MIN_BAR, height));
  });
}
