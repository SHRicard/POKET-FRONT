/** What the rest of the app needs from the audio player of a recording. */
export interface PlayerController {
  /** The audio URL has been resolved and the player can be used. */
  isAvailable: boolean;
  isLoaded: boolean;
  isPlaying: boolean;
  /** Seconds. */
  currentTime: number;
  /** Seconds; 0 while unknown. */
  duration: number;
  rate: number;
  /** User-facing message when the audio could not be loaded. */
  errorMessage: string | null;
  toggle: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  seekBy: (deltaSeconds: number) => void;
  /** Jumps to a position and starts playing (used by transcript segments and citations). */
  seekAndPlay: (seconds: number) => void;
  cycleRate: () => void;
}
