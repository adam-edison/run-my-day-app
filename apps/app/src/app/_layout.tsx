import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';

import { UpdateBar } from '../app-update/UpdateBar';
import { AuthenticationSendingProvider } from '../authentication/AuthenticationSendingProvider';

export default function RootLayout() {
  return (
    <View style={styles.layout}>
      <StatusBar style="dark" />
      <UpdateBar />
      <AuthenticationSendingProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </AuthenticationSendingProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1 },
});
