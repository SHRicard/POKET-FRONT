import { Tabs } from 'expo-router/js-tabs';
import {
  AudioLines,
  ClipboardCheck,
  MessagesSquare,
  Settings,
  type LucideIcon,
} from '@/shared/icons';

import { FloatingDeviceButton } from '@/features/device';
import { AppGuide } from '@/features/guide';
// PHONE-MIC (hidden): phone-mic recording is not offered today; uncomment to bring the button back.
// import { FloatingRecordButton } from '@/features/recordings';
import { LanguageOnboarding } from '@/features/settings';
import { AppTour } from '@/features/tour';
import { strings } from '@/shared/strings';
import { AnimatedTabBar } from '@/shared/ui';

interface TabDefinition {
  name: string;
  title: string;
  icon: LucideIcon;
}

/** A function so the titles follow the current app language. */
const getTabs = (): readonly TabDefinition[] => [
  { name: 'index', title: strings.tabs.recordings, icon: AudioLines },
  { name: 'tasks', title: strings.tabs.tasks, icon: ClipboardCheck },
  { name: 'ask', title: strings.tabs.ask, icon: MessagesSquare },
  { name: 'settings', title: strings.tabs.settings, icon: Settings },
];

export default function TabsLayout() {
  return (
    <>
      <Tabs
        tabBar={(props) => <AnimatedTabBar {...props} />}
        screenOptions={{
          headerShown: false,
        }}>
        {getTabs().map(({ name, title, icon: Icon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{ title, tabBarIcon: ({ color, size }) => <Icon color={color} size={size} /> }}
          />
        ))}
      </Tabs>
      {/* Draggable device-sync button, over every tab. */}
      {/* PHONE-MIC (hidden): <FloatingRecordButton /> */}
      <FloatingDeviceButton />
      {/* One-time tour of the tabs, over everything (including the record button). */}
      <AppTour />
      {/* Step-by-step guide started from Ajustes: points at each element of each tab. */}
      <AppGuide />
      {/* Mandatory language picker until the user has chosen one (and profile ↔ app sync). */}
      <LanguageOnboarding />
    </>
  );
}
