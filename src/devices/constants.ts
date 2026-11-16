/**
 * Constants shared by the device layer.
 * Values tagged [observed] were seen in the original app; [estimated] are educated guesses
 * (see docs/03-dispositivos-y-protocolo.md) and must be confirmed against real hardware.
 */

/** Pocket GATT service [observed]. */
export const POCKET_SERVICE_UUID = '001120a0-2233-4455-6677-889912345678';
/** Command write characteristic [observed]. */
export const POCKET_WRITE_UUID = '001120a2-2233-4455-6677-889912345678';
/** Command response notifications (`MCU&...` frames) [observed]. */
export const POCKET_NOTIFY_UUID = '001120a3-2233-4455-6677-889912345678';
/** Binary notifications: live MP3 audio while recording and file contents [observed]. */
export const POCKET_AUDIO_NOTIFY_UUID = '001120a1-2233-4455-6677-889912345678';
/**
 * Key of the `APP&SK&<key>` handshake the firmware requires before answering any command
 * [observed in the official app's traffic]. Not yet known whether it is global or per device.
 */
export const POCKET_SESSION_KEY = 'b8NfTt6s5qgEiUKx';
/** The Pocket storage answer (`MCU&SPA&<free>&<total>`) is in megabytes [estimated]. */
export const POCKET_SPACE_UNIT_BYTES = 1024 * 1024;

/** MTU requested on connect (the doc recommends 247-512). */
export const DEFAULT_REQUEST_MTU = 247;
/** MTU every BLE link supports; used when the negotiated value is unknown. */
export const MIN_BLE_MTU = 23;
/** ATT header bytes that are not available for payload in a write/notification. */
export const ATT_HEADER_BYTES = 3;

/** Link attempts before giving up: the first one often fails transiently on Android. */
export const CONNECT_ATTEMPTS = 3;
/** Pause between link attempts. */
export const CONNECT_RETRY_DELAY_MS = 1_000;

/** Default per-command timeout (doc 03 §3.2). */
export const DEFAULT_COMMAND_TIMEOUT_MS = 5_000;
/** Timeout for slow commands: long lists, Wi-Fi scans, file transfers. */
export const LONG_COMMAND_TIMEOUT_MS = 30_000;
/**
 * When a firmware does not terminate a list with `END`, a multi-line response is considered
 * complete after this much silence (only once at least one line has arrived).
 */
export const LIST_IDLE_COMPLETE_MS = 400;
/**
 * A notification that fills the whole MTU may continue in the next packet. If nothing follows
 * within this time the buffered bytes are emitted as a complete line.
 */
export const LINE_FLUSH_IDLE_MS = 60;
/** A file download fails when no file bytes arrive for this long. */
export const DOWNLOAD_IDLE_TIMEOUT_MS = 10_000;

/** Kinds accepted by the backend (`DeviceKind` in the API contract). */
export const DEVICE_KIND_POCKET = 'pocket';
export const DEVICE_KIND_GENERIC_BLE = 'generic_ble';

export const POCKET_DEFAULT_NAME = 'Pocket';
export const GENERIC_BLE_DEFAULT_NAME = 'BLE recorder';

/** Android API level that introduced the BLUETOOTH_SCAN / BLUETOOTH_CONNECT runtime permissions. */
export const ANDROID_12_API_LEVEL = 31;

/** Root folder (inside the app document directory) for audio pulled from devices. */
export const DEVICE_AUDIO_ROOT_DIR = 'device-recordings';
