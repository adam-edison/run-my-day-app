import { useEffect, useState } from 'react';
import { Button, Platform, StyleSheet, Text, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import BlockScreen from './BlockScreen';
import { startLoopingTone, stopLoopingTone } from './loopingTone';

const CHANNEL_ID = 'block-start';
const BLOCK_SCREEN = 'block-morning';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function scheduleAlertInOneMinute() {
  const permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) {
    alert('Notification permission was not granted');
    return;
  }
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Block start',
    importance: Notifications.AndroidImportance.MAX,
  });
  const fireDate = new Date(Date.now() + 60_000);
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Morning starts now', body: 'Tap to open the block', data: { screen: BLOCK_SCREEN } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fireDate, channelId: CHANNEL_ID },
  });
  alert(`Alert scheduled for ${fireDate.toLocaleTimeString()}`);
}

function onSchedulePress() {
  scheduleAlertInOneMinute().catch((error) => alert(`Scheduling failed: ${error}`));
}

export default function App() {
  const [screen, setScreen] = useState('home');
  const lastResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const tappedScreen = lastResponse?.notification.request.content.data?.screen;
    if (tappedScreen !== BLOCK_SCREEN) return;
    setScreen(BLOCK_SCREEN);
  }, [lastResponse]);

  if (screen === BLOCK_SCREEN) return <BlockScreen onBack={() => setScreen('home')} />;

  const isWeb = Platform.OS === 'web';
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Spike: alerts and hidden-tab audio</Text>
      {!isWeb && <Button title="Schedule alert in 1 minute" onPress={onSchedulePress} />}
      {isWeb && <Button title="Start looping tone" onPress={startLoopingTone} />}
      {isWeb && <Button title="Stop tone" onPress={stopLoopingTone} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  title: { fontSize: 20 },
});
