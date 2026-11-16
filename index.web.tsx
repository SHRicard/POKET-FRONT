// Entry of the web build. useTeam Pocket only runs on phones, so the browser gets a single page
// that says so and invites the visitor to install the app. None of the app's routes, session or
// device code is bundled for the web.
import { registerRootComponent } from 'expo';

import { MobileOnlyScreen } from '@/features/mobile-only';
import { followDeviceLanguage } from '@/shared/strings';

followDeviceLanguage();
registerRootComponent(MobileOnlyScreen);
