import { Stack } from 'expo-router';

import { AppProviders } from '@/shared/providers/app-providers';
import { selectIsAuthenticated, useAppSelector } from '@/shared/store';
import { strings } from '@/shared/strings';

/** Root stack. Route groups are guarded by the session: logging in / out redirects by itself. */
function RootNavigator() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  return (
    <Stack screenOptions={{ headerBackTitle: strings.common.back }}>
      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={isAuthenticated} redirectTo="/login">
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="recording/[id]" options={{ title: '' }} />
        <Stack.Screen name="templates" options={{ title: strings.templates.title }} />
        <Stack.Screen name="trash" options={{ title: strings.trash.title }} />
        <Stack.Screen name="device" options={{ title: strings.device.title }} />
        <Stack.Screen name="ai-connections" options={{ title: strings.aiConnections.title }} />
        <Stack.Screen name="calendar" options={{ title: strings.calendar.title }} />
        <Stack.Screen name="integrations" options={{ title: strings.integrations.title }} />
      </Stack.Protected>

      {/* A link to a screen that does not exist. Outside the guards: it works signed in or out. */}
      <Stack.Screen name="+not-found" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}
