import { Stack } from 'expo-router';

import { useAppClients } from '../../app.context';
import { useSignedInState } from '../hooks/use-signed-in-state.hook';

export function ProtectedStack() {
  const { sessionState } = useAppClients();
  const { isSignedIn } = useSignedInState(sessionState);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="tasks/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="create-account" />
      </Stack.Protected>
    </Stack>
  );
}
