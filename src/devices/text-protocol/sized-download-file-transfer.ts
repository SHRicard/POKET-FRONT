/**
 * File download as the Pocket firmware does it [observed in the official app's traffic]:
 *
 *   app    -> APP&U&<folder>&<file>        e.g. APP&U&2026-11-23&PH261123163227
 *   device -> MCU&U&<size in bytes>        e.g. MCU&U&169960
 *   device -> exactly <size> bytes as notifications on the binary ("audio") characteristic
 *
 * There is no end frame: the transfer is complete when the announced size has arrived.
 */
import { DOWNLOAD_IDLE_TIMEOUT_MS } from '../constants';
import { concatBytes } from '../encoding';
import { DeviceProtocolError } from '../errors';
import { encodeCommand } from './codec';
import type { FileTransfer, FileTransferContext } from './file-transfer';

const COMPLETE = 1;
const DECIMAL_DIGITS = /^\d+$/;

export function createSizedDownloadFileTransfer(
  context: FileTransferContext,
  idleTimeoutMs = DOWNLOAD_IDLE_TIMEOUT_MS,
): FileTransfer {
  return {
    async download(file, onProgress) {
      const { dialect, binary } = context;
      const spec = dialect.commands.download;
      const command = encodeCommand(dialect, spec.request, [file.folder, file.name]);
      if (!binary) {
        throw new DeviceProtocolError(
          'unsupported',
          'This transport has no binary channel to receive file contents',
          { command },
        );
      }

      const chunks: Uint8Array[] = [];
      let received = 0;
      let expected: number | undefined;
      let idleTimer: ReturnType<typeof setTimeout> | null = null;
      let finish: (error?: Error) => void = () => undefined;
      const done = new Promise<void>((resolve, reject) => {
        finish = (error) => (error ? reject(error) : resolve());
      });
      // `done` may settle before it is awaited (bytes can outrun the size answer).
      done.catch(() => undefined);

      const incomplete = () =>
        new DeviceProtocolError(
          'incomplete_transfer',
          `Expected ${expected ?? '?'} bytes for ${file.name} but received ${received}`,
          { command },
        );
      const armIdleTimer = () => {
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(() => finish(incomplete()), idleTimeoutMs);
      };
      const checkComplete = () => {
        if (expected === undefined) return;
        onProgress?.(expected === 0 ? COMPLETE : Math.min(COMPLETE, received / expected));
        if (received >= expected) finish();
      };

      // Subscribe before sending: the first bytes follow the size answer immediately.
      const unsubscribe = await binary.onBinary((chunk) => {
        chunks.push(chunk);
        received += chunk.length;
        armIdleTimer();
        checkComplete();
      });
      try {
        const [answer] = await context.exchange({
          line: command,
          responses: spec.responses,
          timeoutMs: spec.timeoutMs,
        });
        const sizeText = answer?.args[0]?.trim() ?? '';
        if (!DECIMAL_DIGITS.test(sizeText)) {
          throw new DeviceProtocolError(
            'malformed_response',
            `Unexpected answer "${answer?.raw ?? ''}" (file size expected)`,
            { command, response: answer?.raw },
          );
        }
        expected = Number(sizeText);
        armIdleTimer();
        checkComplete();
        await done;
      } finally {
        if (idleTimer) clearTimeout(idleTimer);
        unsubscribe();
      }

      if (received !== expected) throw incomplete();
      return concatBytes(chunks);
    },
  };
}
