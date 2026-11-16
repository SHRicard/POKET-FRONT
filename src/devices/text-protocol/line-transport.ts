/**
 * Anything able to carry text lines to and from a device: BLE, serial, TCP, the simulator...
 */
export interface LineTransport {
  open(): Promise<void>;
  close(): Promise<void>;
  /** Sends one line exactly as given (the caller already appended any terminator). */
  send(line: string): Promise<void>;
  /** Subscribes to complete lines coming from the device. Returns "unsubscribe". */
  onLine(cb: (line: string) => void): () => void;
  /** Notifies when the link drops without `close()` being called. Returns "unsubscribe". */
  onClose?(cb: (reason?: Error) => void): () => void;
}

/**
 * Optional side channel for raw bytes (the Pocket "Audio Notify" characteristic): live audio
 * frames and, in the best-effort BLE file transfer, file contents.
 */
export interface BinaryNotifySource {
  /** Subscribes to binary chunks. Resolves once the subscription is active. */
  onBinary(cb: (chunk: Uint8Array) => void): Promise<() => void>;
}

export function hasBinaryChannel<T extends LineTransport>(
  transport: T,
): transport is T & BinaryNotifySource {
  return typeof (transport as Partial<BinaryNotifySource>).onBinary === 'function';
}
