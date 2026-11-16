/**
 * Local sync ledger: remembers, per device, which files were already imported (layer L1) or
 * permanently deleted by the user (layer L0), so they are never downloaded again.
 */

/** Minimal async key-value storage (AsyncStorage-like) the ledger persists to. */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

type SyncLedgerState = 'imported' | 'permanently_deleted';

/** Shape defined in docs/02-modelo-de-datos.md. */
export interface SyncLedgerEntry {
  device_hardware_id: string;
  /** `folder/file` */
  device_path: string;
  size_bytes: number;
  imported_at: string;
  recording_id: string;
  state: SyncLedgerState;
}

export type ImportedEntryInput = Omit<SyncLedgerEntry, 'state'>;

export interface SyncLedger {
  get(hardwareId: string, devicePath: string): Promise<SyncLedgerEntry | null>;
  list(hardwareId: string): Promise<SyncLedgerEntry[]>;
  /** Records a file whose upload was confirmed by the backend. */
  markImported(entry: ImportedEntryInput): Promise<void>;
  /** The user deleted the recording for good: never import this device file again. */
  markPermanentlyDeleted(hardwareId: string, devicePath: string): Promise<void>;
  /** Forgets one file (it becomes importable again). */
  remove(hardwareId: string, devicePath: string): Promise<void>;
  /** Forgets everything known about a device (e.g. when it is unlinked). */
  clear(hardwareId: string): Promise<void>;
}

const LEDGER_KEY_PREFIX = 'sync-ledger:v1:';
const LEDGER_DATABASE_NAME = 'sync-ledger';
const LEDGER_STATES: readonly SyncLedgerState[] = ['imported', 'permanently_deleted'];

type DeviceLedger = Record<string, SyncLedgerEntry>;

export class InMemoryKeyValueStore implements KeyValueStore {
  private readonly items = new Map<string, string>();

  async getItem(key: string): Promise<string | null> {
    return this.items.get(key) ?? null;
  }

  async setItem(key: string, value: string): Promise<void> {
    this.items.set(key, value);
  }

  async removeItem(key: string): Promise<void> {
    this.items.delete(key);
  }
}

/**
 * Persistent store backed by `expo-sqlite/kv-store` (its own small SQLite database).
 * The native module is required lazily so tests using `InMemoryKeyValueStore` never load it.
 */
export function createPersistentKeyValueStore(
  databaseName: string = LEDGER_DATABASE_NAME,
): KeyValueStore {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const kvStore = require('expo-sqlite/kv-store') as typeof import('expo-sqlite/kv-store');
  const storage = new kvStore.SQLiteStorage(databaseName);
  return {
    getItem: (key) => storage.getItem(key),
    setItem: (key, value) => storage.setItem(key, value),
    removeItem: (key) => storage.removeItem(key),
  };
}

function isLedgerEntry(value: unknown): value is SyncLedgerEntry {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.device_hardware_id === 'string' &&
    typeof entry.device_path === 'string' &&
    typeof entry.size_bytes === 'number' &&
    typeof entry.imported_at === 'string' &&
    typeof entry.recording_id === 'string' &&
    LEDGER_STATES.includes(entry.state as SyncLedgerState)
  );
}

function parseDeviceLedger(key: string, text: string | null): DeviceLedger {
  if (text === null) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (cause) {
    throw new Error(`Sync ledger "${key}" is not valid JSON: ${String(cause)}`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`Sync ledger "${key}" has an unexpected shape`);
  }
  const entries = Object.entries(parsed as Record<string, unknown>);
  const invalid = entries.find(([, entry]) => !isLedgerEntry(entry));
  if (invalid) throw new Error(`Sync ledger "${key}" has an invalid entry for "${invalid[0]}"`);
  return parsed as DeviceLedger;
}

/**
 * `SyncLedger` stored as one JSON document per device in a `KeyValueStore`.
 * Writes for the same device are serialised so concurrent updates cannot overwrite each other.
 */
export class KeyValueSyncLedger implements SyncLedger {
  private readonly writeChains = new Map<string, Promise<void>>();

  constructor(
    private readonly store: KeyValueStore,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async get(hardwareId: string, devicePath: string): Promise<SyncLedgerEntry | null> {
    const ledger = await this.read(hardwareId);
    return ledger[devicePath] ?? null;
  }

  async list(hardwareId: string): Promise<SyncLedgerEntry[]> {
    return Object.values(await this.read(hardwareId));
  }

  markImported(entry: ImportedEntryInput): Promise<void> {
    return this.update(entry.device_hardware_id, (ledger) => {
      ledger[entry.device_path] = { ...entry, state: 'imported' };
    });
  }

  markPermanentlyDeleted(hardwareId: string, devicePath: string): Promise<void> {
    return this.update(hardwareId, (ledger) => {
      const existing = ledger[devicePath];
      ledger[devicePath] = {
        device_hardware_id: hardwareId,
        device_path: devicePath,
        size_bytes: existing?.size_bytes ?? 0,
        imported_at: existing?.imported_at ?? this.now().toISOString(),
        recording_id: existing?.recording_id ?? '',
        state: 'permanently_deleted',
      };
    });
  }

  remove(hardwareId: string, devicePath: string): Promise<void> {
    return this.update(hardwareId, (ledger) => {
      delete ledger[devicePath];
    });
  }

  clear(hardwareId: string): Promise<void> {
    return this.enqueue(hardwareId, () => this.store.removeItem(this.keyOf(hardwareId)));
  }

  private keyOf(hardwareId: string): string {
    return `${LEDGER_KEY_PREFIX}${hardwareId}`;
  }

  private async read(hardwareId: string): Promise<DeviceLedger> {
    const key = this.keyOf(hardwareId);
    return parseDeviceLedger(key, await this.store.getItem(key));
  }

  private update(hardwareId: string, mutate: (ledger: DeviceLedger) => void): Promise<void> {
    return this.enqueue(hardwareId, async () => {
      const ledger = await this.read(hardwareId);
      mutate(ledger);
      await this.store.setItem(this.keyOf(hardwareId), JSON.stringify(ledger));
    });
  }

  /** Runs `task` after every previously queued write for the same device has settled. */
  private enqueue(hardwareId: string, task: () => Promise<void>): Promise<void> {
    const previous = this.writeChains.get(hardwareId) ?? Promise.resolve();
    const result = previous.then(task);
    // The chain itself must not stay rejected, or one failed write would block all later ones.
    // The failure is still reported to the caller through `result`.
    this.writeChains.set(hardwareId, result.catch(() => undefined));
    return result;
  }
}

export function createSyncLedger(store: KeyValueStore): SyncLedger {
  return new KeyValueSyncLedger(store);
}
