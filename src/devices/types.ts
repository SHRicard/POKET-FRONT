/**
 * Generic device layer contracts (docs/03-dispositivos-y-protocolo.md §3).
 * Every screen talks to a `RecorderAdapter`; nothing outside `src/devices` should depend on a
 * concrete device model, only on `capabilities()`.
 */

export interface Capabilities {
  battery: boolean;
  storageInfo: boolean;
  recordControl: boolean;
  pauseResume: boolean;
  listFiles: boolean;
  download: boolean;
  delete: boolean;
  setTime: boolean;
  liveAudio: boolean;
  usbToggle: boolean;
  wifiTransfer: boolean;
  directCloudUpload: boolean;
  firmwareUpdate: boolean;
  rawCommands: boolean;
  powerOff: boolean;
}

export type RecState = 'idle' | 'recording' | 'paused' | 'unknown';

export interface DeviceStatus {
  batteryPct?: number;
  charging?: boolean;
  recording: RecState;
  freeBytes?: number;
  totalBytes?: number;
  usbAccess?: boolean;
}

export interface DeviceFile {
  folder: string;
  name: string;
  /** `0` when the listing does not report sizes (the download learns the real size). */
  sizeBytes: number;
  /** Duration reported by the listing, when the firmware sends it. */
  durationSec?: number;
  /** ISO-8601 UTC timestamp, when it can be derived from the file name. */
  recordedAt?: string;
}

export interface DeviceInfo {
  hardwareId: string;
  name: string;
  model?: string;
  firmwareVersion?: string;
}

export type DeviceEvent =
  | { type: 'recording_state'; state: RecState }
  /** The device finished (stopped and saved) a recording: a good moment to sync. */
  | { type: 'recording_finished' }
  | { type: 'battery'; batteryPct: number; charging?: boolean }
  | { type: 'disconnected' }
  /** Any other unsolicited line from the device (button presses, call events...). */
  | { type: 'raw'; line: string };

export interface RecorderAdapter {
  /** 'pocket' | 'generic_ble' | 'usb' | 'phone_mic' | 'import' */
  readonly kind: string;
  capabilities(): Capabilities;
  connect(): Promise<DeviceInfo>;
  disconnect(): Promise<void>;
  status(): Promise<DeviceStatus>;
  listFolders(): Promise<string[]>;
  listFiles(folder: string): Promise<DeviceFile[]>;
  /** Resolves with the local file URI. */
  download(file: DeviceFile, onProgress?: (p: number) => void): Promise<string>;
  delete?(file: DeviceFile): Promise<void>;
  startRecording?(): Promise<void>;
  stopRecording?(): Promise<void>;
  pause?(): Promise<void>;
  resume?(): Promise<void>;
  setTime?(date: Date): Promise<void>;
  /** Resolves with an "unsubscribe" function. */
  liveAudio?(onFrame: (chunk: Uint8Array) => void): Promise<() => void>;
  raw?(line: string): Promise<string>;
  onEvent?(cb: (e: DeviceEvent) => void): () => void;
}

export const NO_CAPABILITIES: Capabilities = {
  battery: false,
  storageInfo: false,
  recordControl: false,
  pauseResume: false,
  listFiles: false,
  download: false,
  delete: false,
  setTime: false,
  liveAudio: false,
  usbToggle: false,
  wifiTransfer: false,
  directCloudUpload: false,
  firmwareUpdate: false,
  rawCommands: false,
  powerOff: false,
};

/** `folder/name`: the path stored by the backend as `device_path` and used by the sync ledger. */
const DEVICE_PATH_SEPARATOR = '/';

export function devicePathOf(file: Pick<DeviceFile, 'folder' | 'name'>): string {
  return `${file.folder}${DEVICE_PATH_SEPARATOR}${file.name}`;
}
