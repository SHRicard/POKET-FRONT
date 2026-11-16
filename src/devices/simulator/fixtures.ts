/** Fake filesystem and identity of the simulated recorder. */

export interface SimulatedFile {
  folder: string;
  name: string;
  bytes: Uint8Array;
}

export const SIMULATOR_HARDWARE_ID = 'SIM:00:11:22:33:44';
export const SIMULATOR_FIRMWARE_VERSION = '1.8.5-sim';
export const SIMULATOR_NAME = 'Pocket (simulator)';
export const SIMULATOR_MODEL = 'simulator';
export const SIMULATOR_BATTERY_PCT = 82;
export const SIMULATOR_TOTAL_BYTES = 64 * 1024 * 1024;
/** Size of the file created when a simulated recording is stopped. */
export const SIMULATOR_NEW_RECORDING_BYTES = 1024;

/** MPEG-1 Layer III, 128 kbps, 44.1 kHz, no CRC: a valid MP3 frame header. */
const MP3_FRAME_HEADER = [0xff, 0xfb, 0x90, 0x00];
/** Empty ID3v2.3 tag: "ID3", version 3.0, no flags, syncsafe size 0. */
const ID3V2_EMPTY_TAG = [0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00];
const FILLER_MULTIPLIER = 31;
const BYTE_MASK = 0xff;

/** Deterministic bytes that start with a real MP3 header (optionally preceded by an ID3 tag). */
export function fakeMp3Bytes(sizeBytes: number, seed: number, withId3Tag = false): Uint8Array {
  const header = withId3Tag ? [...ID3V2_EMPTY_TAG, ...MP3_FRAME_HEADER] : MP3_FRAME_HEADER;
  const bytes = new Uint8Array(Math.max(sizeBytes, header.length));
  bytes.set(header);
  for (let i = header.length; i < bytes.length; i++) {
    bytes[i] = (i * FILLER_MULTIPLIER + seed) & BYTE_MASK;
  }
  return bytes;
}

/** 4 small recordings across 2 day folders (docs/30 §9 acceptance criteria). */
export function createDefaultSimulatedFiles(): SimulatedFile[] {
  return [
    { folder: '2026-11-14', name: '20261114093000.mp3', bytes: fakeMp3Bytes(640, 1, true) },
    { folder: '2026-11-14', name: '20261114151500.mp3', bytes: fakeMp3Bytes(960, 2) },
    { folder: '2026-11-15', name: '20261115080501.mp3', bytes: fakeMp3Bytes(1280, 3) },
    { folder: '2026-11-15', name: 'PH261115174233.mp3', bytes: fakeMp3Bytes(800, 4, true) },
  ];
}
