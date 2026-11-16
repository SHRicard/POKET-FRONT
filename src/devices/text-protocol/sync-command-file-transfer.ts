/**
 * BEST-EFFORT / UNVERIFIED file transfer over the text protocol.
 *
 * The real framing of a BLE file download is NOT documented (docs/03 §8). This strategy assumes:
 *
 *   app    -> APP&SYNC&<folder>/<file>
 *   device -> MCU&SYNC&OK            (optionally preceded by MCU&SYNC&PENDING)
 *   device -> raw file bytes as notifications on the binary ("audio") characteristic
 *   device -> MCU&SYNC&END&          (or MCU&SYNC&ERR at any point)
 *
 * It is validated only against the in-memory simulator, which implements the same assumption.
 * Everything specific to that guess is isolated in this file: once the real framing is captured
 * (HCI snoop log of the official app), replace this strategy without touching the adapter.
 */
import { concatBytes } from '../encoding';
import { DeviceProtocolError } from '../errors';
import { devicePathInDialect } from './paths';
import { encodeCommand } from './codec';
import type { FileTransfer, FileTransferContext } from './file-transfer';

const COMPLETE = 1;

export function createSyncCommandFileTransfer(context: FileTransferContext): FileTransfer {
  return {
    async download(file, onProgress) {
      const { dialect, binary } = context;
      const spec = dialect.commands.syncFile;
      const command = encodeCommand(dialect, spec.request, [devicePathInDialect(dialect, file)]);
      if (!binary) {
        throw new DeviceProtocolError(
          'unsupported',
          'This transport has no binary channel to receive file contents',
          { command },
        );
      }

      const chunks: Uint8Array[] = [];
      let received = 0;
      const unsubscribe = await binary.onBinary((chunk) => {
        chunks.push(chunk);
        received += chunk.length;
        context.keepAlive();
        if (file.sizeBytes > 0) onProgress?.(Math.min(COMPLETE, received / file.sizeBytes));
      });
      try {
        await context.exchange({
          line: command,
          responses: spec.responses,
          terminators: spec.terminators,
          multiLine: true,
          timeoutMs: spec.timeoutMs,
        });
      } finally {
        unsubscribe();
      }

      if (file.sizeBytes > 0 && received !== file.sizeBytes) {
        throw new DeviceProtocolError(
          'incomplete_transfer',
          `Expected ${file.sizeBytes} bytes for ${file.name} but received ${received}`,
          { command },
        );
      }
      onProgress?.(COMPLETE);
      return concatBytes(chunks);
    },
  };
}
