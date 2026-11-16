import { HardDrive, Trash2 } from '@/shared/icons';
import { strings } from '@/shared/strings';
import type { SheetOption } from '@/shared/ui';

import type { AfterSyncChoice } from '../hooks/use-sync-request';

/** Options of the one-time "keep a copy on the device?" question. A function: follows the language. */
export const getAfterSyncOptions = (): SheetOption<AfterSyncChoice>[] => [
  {
    value: 'keep',
    label: strings.device.afterSyncKeep,
    description: strings.device.afterSyncKeepHint,
    icon: HardDrive,
  },
  {
    value: 'delete',
    label: strings.device.afterSyncDelete,
    description: strings.device.afterSyncDeleteHint,
    icon: Trash2,
  },
];
