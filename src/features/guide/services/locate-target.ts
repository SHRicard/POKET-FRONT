import { Dimensions } from 'react-native';

import { getSpotlightTarget, type SpotlightRect } from '@/shared/ui';

/** Time for the tab switch to render before looking for the element. */
const SETTLE_MS = 350;
/** A scrolled-into-view element is measured after the next frames. */
const AFTER_REVEAL_MS = 80;
const POLL_MS = 100;
/** Give up (and skip the step) when the element does not show up in this time. */
const TIMEOUT_MS = 1500;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isOnScreen(rect: SpotlightRect): boolean {
  const { height } = Dimensions.get('window');
  return rect.y + rect.height > 0 && rect.y < height;
}

/**
 * Finds the spotlight target `id` on screen (scrolling it into view when it can), or null
 * when it is not there: an empty library has no latest recording, no linked device no button.
 */
export async function locateSpotlightTarget(
  id: string,
  { afterTabChange }: { afterTabChange: boolean },
): Promise<SpotlightRect | null> {
  // Same tab as the previous step: the element is already on screen, no need to wait.
  if (afterTabChange) await wait(SETTLE_MS);
  const deadline = Date.now() + TIMEOUT_MS;
  let isRevealed = false;
  while (Date.now() < deadline) {
    const target = getSpotlightTarget(id);
    if (target) {
      if (!isRevealed && target.reveal) {
        await target.reveal();
        isRevealed = true;
        await wait(AFTER_REVEAL_MS);
      }
      const rect = await target.measure();
      if (rect && isOnScreen(rect)) return rect;
    }
    await wait(POLL_MS);
  }
  return null;
}
