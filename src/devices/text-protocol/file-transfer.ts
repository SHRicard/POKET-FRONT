import type { DeviceFile } from '../types';
import type { DecodedLine } from './codec';
import type { TextDialect } from './dialect';
import type { ExchangeRequest } from './exchange-queue';
import type { BinaryNotifySource } from './line-transport';

/**
 * Strategy that pulls the bytes of one file from the device. The text protocol documentation does
 * not specify how files travel, so the adapter never hard-codes it: each transport/device family
 * injects its own strategy.
 */
export interface FileTransfer {
  download(file: DeviceFile, onProgress?: (progress: number) => void): Promise<Uint8Array>;
}

/** What the adapter lends to a transfer strategy that needs to talk to the device. */
export interface FileTransferContext {
  dialect: TextDialect;
  /** Runs a command through the adapter's FIFO queue. */
  exchange(request: ExchangeRequest): Promise<DecodedLine[]>;
  /** Restarts the timeout of the command in flight (call it while data keeps flowing). */
  keepAlive(): void;
  /** Binary side channel, when the transport has one. */
  binary?: BinaryNotifySource;
}

export type FileTransferFactory = (context: FileTransferContext) => FileTransfer;
