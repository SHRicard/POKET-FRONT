/**
 * Where downloaded audio is persisted. Injected into adapters so tests can use an in-memory fake
 * while the app uses `expo-file-system` (see `expo-file-store.ts`).
 */
export interface FileStore {
  /** Writes `bytes` at the given path segments (folders..., file name). Resolves with the URI. */
  write(pathSegments: readonly string[], bytes: Uint8Array): Promise<string>;
  /** Reads up to `length` bytes from the start of a stored file. */
  readHead(uri: string, length: number): Promise<Uint8Array>;
  remove(uri: string): Promise<void>;
}

const UNSAFE_SEGMENT_CHARS = /[^A-Za-z0-9._-]/g;
const SEGMENT_REPLACEMENT = '_';
const DOT_ONLY_SEGMENT = /^\.+$/;

/**
 * Device-provided names are untrusted input: keep only characters that are safe in a file name so
 * a hostile/buggy firmware cannot escape the storage folder (`../`).
 */
function sanitizePathSegment(segment: string): string {
  const cleaned = segment.replace(UNSAFE_SEGMENT_CHARS, SEGMENT_REPLACEMENT);
  if (cleaned === '' || DOT_ONLY_SEGMENT.test(cleaned)) {
    throw new Error(`Invalid path segment: ${JSON.stringify(segment)}`);
  }
  return cleaned;
}

export function sanitizePathSegments(segments: readonly string[]): string[] {
  if (segments.length === 0) throw new Error('A file path needs at least one segment');
  return segments.map(sanitizePathSegment);
}

const IN_MEMORY_URI_SCHEME = 'memory://';

export class InMemoryFileStore implements FileStore {
  private readonly files = new Map<string, Uint8Array>();

  async write(pathSegments: readonly string[], bytes: Uint8Array): Promise<string> {
    const uri = `${IN_MEMORY_URI_SCHEME}${sanitizePathSegments(pathSegments).join('/')}`;
    this.files.set(uri, bytes.slice());
    return uri;
  }

  async readHead(uri: string, length: number): Promise<Uint8Array> {
    return this.require(uri).slice(0, length);
  }

  async remove(uri: string): Promise<void> {
    this.files.delete(uri);
  }

  /** Test helper: full contents of a stored file. */
  read(uri: string): Uint8Array {
    return this.require(uri).slice();
  }

  has(uri: string): boolean {
    return this.files.has(uri);
  }

  private require(uri: string): Uint8Array {
    const bytes = this.files.get(uri);
    if (!bytes) throw new Error(`File not found: ${uri}`);
    return bytes;
  }
}
