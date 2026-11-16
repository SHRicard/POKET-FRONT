import { useGetSettingsQuery, useUpdateSettingsMutation } from '@/features/settings';
import { getErrorMessage } from '@/shared/api';
import { notify } from '@/shared/lib/confirm';
import { strings } from '@/shared/strings';

import { TourCarousel } from './tour-carousel';

/**
 * One-time tour of the app. It shows while the profile flag `tour_completed` is false (the
 * default) and the language has been picked; finishing or skipping it sets the flag to true.
 * "Ver el tour de la app" in Ajustes sets it back to false.
 */
export function AppTour() {
  const { data: settings } = useGetSettingsQuery();
  const [updateSettings] = useUpdateSettingsMutation();

  // Strict `false`: a backend without the field must not show the tour on every launch.
  const isVisible = settings?.language_confirmed === true && settings.tour_completed === false;
  if (!isVisible) return null;

  const complete = async () => {
    // Optimistic: the overlay closes at once and comes back if the request fails.
    const result = await updateSettings({ tour_completed: true });
    if (result.error) notify(strings.settings.saveFailed, getErrorMessage(result.error));
  };

  return <TourCarousel onDone={() => void complete()} />;
}
