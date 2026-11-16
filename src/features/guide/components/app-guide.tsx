import { useAppDispatch, useAppSelector } from '@/shared/store';

import { selectIsGuideActive, stopGuide } from '../model/guide-slice';
import { GuideOverlay } from './guide-overlay';

/** Mounted over the tabs: shows the step-by-step guide while it runs (started from Ajustes). */
export function AppGuide() {
  const isActive = useAppSelector(selectIsGuideActive);
  const dispatch = useAppDispatch();
  if (!isActive) return null;
  return <GuideOverlay onClose={() => dispatch(stopGuide())} />;
}
