import { strings } from '@/shared/strings';

import type { SyncResultSummary } from './connection-slice';

/** One-line outcome of a sync run, for the device panel and the floating device button. */
export function syncResultLabel(result: SyncResultSummary): string {
  if (result.skipped) return strings.device.syncSkipped[result.skipped];
  if (result.failedCount > 0) return strings.device.syncFailed(result.failedCount);
  return result.imported > 0 ? strings.device.syncDone(result.imported) : strings.device.syncNothing;
}
