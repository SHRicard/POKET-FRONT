import { DEVICE_KIND_POCKET } from '../constants';
import type { FileStore } from '../file-store';
import { SIMULATOR_MODEL, SIMULATOR_NAME } from '../simulator/fixtures';
import {
  SimulatedRecorder,
  createSimulatorFileTransfer,
  type SimulatedRecorderOptions,
} from '../simulator/simulated-recorder';
import type { FileTransferFactory } from '../text-protocol/file-transfer';
import { TextProtocolAdapter } from '../text-protocol/text-protocol-adapter';

/** Latency per answer in demo mode, so progress indicators are visible. */
const SIMULATOR_DEMO_LATENCY_MS = 40;

export interface SimulatorAdapterOptions {
  fileStore: FileStore;
  /** Firmware instance to talk to. Defaults to the app-wide shared simulator. */
  recorder?: SimulatedRecorder;
  /** Overrides the direct file transfer (e.g. to exercise the `SYNC` framing in tests). */
  fileTransfer?: FileTransferFactory;
  commandTimeoutMs?: number;
  /** Clock sent to the device on connect (tests). */
  now?: () => Date;
}

let sharedRecorder: SimulatedRecorder | null = null;

/**
 * The simulated firmware used by demo mode. It is shared so its state (deleted files, new
 * recordings) survives re-creating the adapter, like a real device would.
 */
function getSharedSimulatedRecorder(options?: SimulatedRecorderOptions): SimulatedRecorder {
  if (!sharedRecorder) {
    sharedRecorder = new SimulatedRecorder({ responseDelayMs: SIMULATOR_DEMO_LATENCY_MS, ...options });
  }
  return sharedRecorder;
}

/**
 * Adapter over the in-memory firmware. It reports the `pocket` kind because it simulates a
 * Pocket and the backend only accepts known device kinds.
 */
export function createSimulatorAdapter(options: SimulatorAdapterOptions): TextProtocolAdapter {
  const recorder = options.recorder ?? getSharedSimulatedRecorder();
  return new TextProtocolAdapter({
    kind: DEVICE_KIND_POCKET,
    name: SIMULATOR_NAME,
    model: SIMULATOR_MODEL,
    transport: recorder,
    fileStore: options.fileStore,
    fileTransfer: options.fileTransfer ?? createSimulatorFileTransfer(recorder),
    commandTimeoutMs: options.commandTimeoutMs,
    now: options.now,
    // The simulator has a binary channel, but it carries file bytes, not live audio.
    capabilities: { liveAudio: false },
  });
}
