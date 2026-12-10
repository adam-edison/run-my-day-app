import { Stack } from 'expo-router';

import { useSignedInState } from '../hooks/use-signed-in-state.hook';

export function ProtectedStack() {
  const { isSignedIn } = useSignedInState();
  const isSignedOut = !isSignedIn;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="index" />
      </Stack.Protected>
      <Stack.Protected guard={isSignedOut}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="create-account" />
      </Stack.Protected>
    </Stack>
  );
}
