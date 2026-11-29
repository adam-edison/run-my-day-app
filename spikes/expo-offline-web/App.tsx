import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

function registerServiceWorker() {
  if (Platform.OS !== 'web') return;
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js');
}

export default function App() {
  const [now, setNow] = useState(new Date());

  useEffect(registerServiceWorker, []);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.container}>
      <Text>Run My Day spike: offline OK</Text>
      <Text>{now.toLocaleTimeString()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
