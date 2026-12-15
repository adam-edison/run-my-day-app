import { Stack } from 'expo-router';

import { useAppClients } from '../../app.context';
import { useBuildSupportStatus } from '../../app-update/hooks/use-build-support-status.hook';
import { useAutomaticTimeZone } from '../../day-and-time/hooks/use-automatic-time-zone.hook';
import { AppNavigation } from '../../navigation/components/AppNavigation.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { useSignedInState } from '../hooks/use-signed-in-state.hook';
import { ExpiredSessionSignIn } from './ExpiredSessionSignIn.component';

export function ProtectedStack() {
  const { sessionState } = useAppClients();
  const { isSignedIn, isExpired } = useSignedInState(sessionState);
  const isSupportedBuild = useBuildSupportStatus() === 'supported';
  const isAppOpen = isSignedIn || isExpired;
  const isAppShown = isAppOpen && isSupportedBuild;
  useAutomaticTimeZone(isAppShown);
  const colors = useThemeColors();

  return (
    <AppNavigation isShown={isAppShown}>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      >
        <Stack.Protected guard={isAppShown}>
          <Stack.Screen name="index" />
          <Stack.Screen name="tasks/index" />
          <Stack.Screen name="tasks/[id]" />
          <Stack.Screen name="history/index" />
          <Stack.Screen name="settings" />
        </Stack.Protected>
        <Stack.Protected guard={isSupportedBuild && !isAppOpen}>
          <Stack.Screen name="sign-in" />
          <Stack.Screen name="create-account" />
        </Stack.Protected>
        <Stack.Protected guard={!isSupportedBuild}>
          <Stack.Screen name="unsupported-build" />
        </Stack.Protected>
      </Stack>
      {isAppShown && isExpired && <ExpiredSessionSignIn />}
    </AppNavigation>
  );
}
