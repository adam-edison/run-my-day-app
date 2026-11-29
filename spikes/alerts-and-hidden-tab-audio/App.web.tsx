import { Button, StyleSheet, Text, View } from 'react-native';
import { startLoopingTone, stopLoopingTone } from './loopingTone';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Spike: alerts and hidden-tab audio</Text>
      <Button title="Start looping tone" onPress={startLoopingTone} />
      <Button title="Stop tone" onPress={stopLoopingTone} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  title: { fontSize: 20 },
});
