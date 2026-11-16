import { devicePathOf, type DeviceFile } from '../devices/types';
import type { SyncLedgerEntry } from './ledger';

/**
 * Layers that decide a device file must NOT be imported (docs/04 §4.3), checked in order:
 *  L0 permanently deleted by the user -> never re-import
 *  L1 local ledger                    -> already imported from this device
 *  L2 local recordings                -> a local recording already has that device path
 *  L3 backend                         -> already in the cloud
 */
type SyncSkipLayer = 'L0_permanently_deleted' | 'L1_ledger' | 'L2_local' | 'L3_remote';

export interface PlannerInput {
  /** Files currently on the device. */
  files: readonly DeviceFile[];
  /** Ledger entries of this device. */
  ledgerEntries: readonly SyncLedgerEntry[];
  /** Device paths of local recordings coming from this device. */
  localDevicePaths: readonly string[];
  /** Device paths the backend already holds for this device. */
  remoteDevicePaths: readonly string[];
}

export interface SyncPlan {
  /** Files to download and upload, most recent first. */
  pending: DeviceFile[];
  skipped: { file: DeviceFile; layer: SyncSkipLayer }[];
}

function pathsInState(entries: readonly SyncLedgerEntry[], state: SyncLedgerEntry['state']): Set<string> {
  return new Set(entries.filter((entry) => entry.state === state).map((entry) => entry.device_path));
}

function newestFirst(a: DeviceFile, b: DeviceFile): number {
  return devicePathOf(b).localeCompare(devicePathOf(a));
}

/** Pure function: which device files still have to be imported, and why the others are not. */
export function planSync(input: PlannerInput): SyncPlan {
  const layers: [SyncSkipLayer, Set<string>][] = [
    ['L0_permanently_deleted', pathsInState(input.ledgerEntries, 'permanently_deleted')],
    ['L1_ledger', pathsInState(input.ledgerEntries, 'imported')],
    ['L2_local', new Set(input.localDevicePaths)],
    ['L3_remote', new Set(input.remoteDevicePaths)],
  ];

  const plan: SyncPlan = { pending: [], skipped: [] };
  const seen = new Set<string>();
  for (const file of input.files) {
    const path = devicePathOf(file);
    if (seen.has(path)) continue; // the device listed the same file twice
    seen.add(path);
    const hit = layers.find(([, paths]) => paths.has(path));
    if (hit) plan.skipped.push({ file, layer: hit[0] });
    else plan.pending.push(file);
  }
  plan.pending.sort(newestFirst);
  return plan;
}

/**
 * Step 1 of the algorithm: most recent folders first, optionally limited to a window of days
 * (folders are one per UTC day and sort chronologically by name).
 */
export function selectFolders(folders: readonly string[], maxFolders?: number): string[] {
  const newest = [...new Set(folders)].sort((a, b) => b.localeCompare(a));
  return maxFolders === undefined ? newest : newest.slice(0, Math.max(0, maxFolders));
}
