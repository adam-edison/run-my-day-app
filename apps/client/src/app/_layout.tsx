import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { useFonts } from 'expo-font';
import { useState } from 'react';

import { createAppClients } from '../app.container';
import { AppClientsContext } from '../app.context';
import { ProtectedStack } from '../authentication/components/ProtectedStack.component';

export { ErrorBoundary } from 'expo-router';

export default function RootLayout() {
  const [clients] = useState(createAppClients);
  const [fontsLoaded, fontError] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
  });

  if (!fontsLoaded && fontError === null) {
    return null;
  }

  return (
    <AppClientsContext value={clients}>
      <ProtectedStack />
    </AppClientsContext>
  );
}
