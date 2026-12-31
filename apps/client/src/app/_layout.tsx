import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { Outfit_700Bold } from '@expo-google-fonts/outfit/700Bold';
import { useFonts } from 'expo-font';
import { Slot, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { createAppClients } from '../app.container';
import { AppClientsContext } from '../app.context';
import { UpdateBar } from '../app-update/components/UpdateBar.component';
import { ProtectedStack } from '../authentication/components/ProtectedStack.component';
import { TabLockGate } from '../device-data/components/TabLockGate.component';
import { ThemeChoiceProvider } from '../theme/components/ThemeChoiceProvider.component';

export { ErrorBoundary } from 'expo-router';

export default function RootLayout() {
  const [clients] = useState(createAppClients);
  useEffect(() => clients.appUpdate.start(), [clients]);
  useEffect(() => clients.pageReturn.start(), [clients]);
  const [fontsLoaded, fontError] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
  });

  if (!fontsLoaded && fontError === null) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <AppClientsContext value={clients}>
        <ThemeChoiceProvider>
          <AppPages />
        </ThemeChoiceProvider>
      </AppClientsContext>
    </GestureHandlerRootView>
  );
}

function AppPages() {
  const isOutsideTheApp = usePathname() === '/brave-music-folders';

  if (isOutsideTheApp) {
    return <Slot />;
  }

  return (
    <TabLockGate>
      <UpdateBar />
      <ProtectedStack />
    </TabLockGate>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
