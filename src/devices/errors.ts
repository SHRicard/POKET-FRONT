export type DeviceProtocolErrorCode =
  /** No matching response within the command timeout. */
  | 'timeout'
  /** The device answered with an `&ERR` frame. */
  | 'device_error'
  /** The device answered `MCU&UNKNOWN` (command not supported by this firmware). */
  | 'unknown_command'
  /** The device answered `MCU&TIMEOUT`. */
  | 'device_timeout'
  /** The response arrived but could not be parsed. */
  | 'malformed_response'
  /** A command was issued before `connect()` or after `disconnect()`. */
  | 'not_connected'
  /** The link dropped while a command was pending. */
  | 'transport_closed'
  /** A file transfer finished with fewer/more bytes than announced. */
  | 'incomplete_transfer'
  /** The adapter has no way of performing the requested operation. */
  | 'unsupported'
  /** The device rejected the session handshake. */
  | 'auth_failed';

export class DeviceProtocolError extends Error {
  readonly code: DeviceProtocolErrorCode;
  /** Command line that triggered the error, when known (e.g. `APP&D&2026-11-14/x.mp3`). */
  readonly command?: string;
  /** Raw device frame behind the error, when there is one (e.g. `MCU&D&ERR`). */
  readonly response?: string;

  constructor(
    code: DeviceProtocolErrorCode,
    message: string,
    details: { command?: string; response?: string } = {},
  ) {
    super(message);
    this.name = 'DeviceProtocolError';
    this.code = code;
    this.command = details.command;
    this.response = details.response;
  }
}

export function isDeviceProtocolError(error: unknown): error is DeviceProtocolError {
  return error instanceof DeviceProtocolError;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
