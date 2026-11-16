import { strings } from '@/shared/strings';

export type TourStepKey =
  | 'welcome'
  | 'capture'
  | 'recordings'
  | 'recording'
  | 'tasks'
  | 'ask'
  | 'connect'
  | 'assistants'
  | 'settings';

/** Page order: what the app does, how audio gets in, the tabs, the connections, then Ajustes. */
const STEP_ORDER: readonly TourStepKey[] = [
  'welcome',
  'capture',
  'recordings',
  'recording',
  'tasks',
  'ask',
  'connect',
  'assistants',
  'settings',
];

export interface TourStep {
  key: TourStepKey;
  title: string;
  body: string;
}

/** The tour pages. A function so the copy follows the current app language. */
export const getTourSteps = (): readonly TourStep[] =>
  STEP_ORDER.map((key) => ({ key, ...strings.tour.steps[key] }));

/** Page shown for a horizontal scroll offset (pages are `pageWidth` wide), clamped to the steps. */
export function pageAtOffset(offsetX: number, pageWidth: number, pageCount: number): number {
  if (pageWidth <= 0 || pageCount <= 0) return 0;
  return Math.min(pageCount - 1, Math.max(0, Math.round(offsetX / pageWidth)));
}
