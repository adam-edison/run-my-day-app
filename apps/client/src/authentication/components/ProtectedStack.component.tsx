import { Stack } from 'expo-router';

import { useAppClients } from '../../app.context';
import { useBuildSupportStatus } from '../../app-update/hooks/use-build-support-status.hook';
import { useAutomaticTimeZone } from '../../day-and-time/hooks/use-automatic-time-zone.hook';
import { useDeviceSync } from '../../device-data/hooks/use-device-sync.hook';
import { SyncStateContext } from '../../device-data/sync-state.context';
import { AppNavigation } from '../../navigation/components/AppNavigation.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { useReturnAddress } from '../hooks/use-return-address.hook';
import { useSignedInState } from '../hooks/use-signed-in-state.hook';

export function ProtectedStack() {
  const { sessionState } = useAppClients();
  const { isSignedIn, isExpired } = useSignedInState(sessionState);
  useReturnAddress(isSignedIn, isExpired);
  const isSupportedBuild = useBuildSupportStatus() === 'supported';
  const isAppShown = isSignedIn && isSupportedBuild;
  useAutomaticTimeZone(isAppShown);
  const syncState = useDeviceSync(isAppShown);
  const colors = useThemeColors();

  return (
    <SyncStateContext value={syncState}>
      <AppNavigation isShown={isAppShown} isExpired={isExpired}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Protected guard={isAppShown}>
            <Stack.Screen name="index" />
            <Stack.Screen name="routines/index" />
            <Stack.Screen name="routines/[id]" />
            <Stack.Screen name="routines/[id]/run" />
            <Stack.Screen name="tasks/index" />
            <Stack.Screen name="tasks/[id]" />
            <Stack.Screen name="history/index" />
            <Stack.Screen name="settings" />
          </Stack.Protected>
          <Stack.Protected guard={isSupportedBuild && !isSignedIn}>
            <Stack.Screen name="sign-in" />
            <Stack.Screen name="create-account" />
          </Stack.Protected>
          <Stack.Protected guard={!isSupportedBuild}>
            <Stack.Screen name="unsupported-build" />
          </Stack.Protected>
        </Stack>
      </AppNavigation>
    </SyncStateContext>
  );
}
