import { Stack } from 'expo-router';

import { useAppClients } from '../../app.context';
import { useAutomaticTimeZone } from '../../day-and-time/hooks/use-automatic-time-zone.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { useSignedInState } from '../hooks/use-signed-in-state.hook';

export function ProtectedStack() {
  const { sessionState } = useAppClients();
  const { isSignedIn } = useSignedInState(sessionState);
  useAutomaticTimeZone(isSignedIn);
  const colors = useThemeColors();

  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="tasks/[id]" />
        <Stack.Screen name="settings" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="create-account" />
      </Stack.Protected>
    </Stack>
  );
}
