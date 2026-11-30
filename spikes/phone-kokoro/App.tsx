import { useState } from 'react';
import { Button, ScrollView, StyleSheet, Text } from 'react-native';
import { createAudioPlayer } from 'expo-audio';
import { Paths } from 'expo-file-system';
import { assetModelPath } from 'react-native-sherpa-onnx';
import { createTTS, saveAudioToFile } from 'react-native-sherpa-onnx/tts';

const ANNOUNCEMENT =
  'Next up, squats, one minute. Keep your feet shoulder width apart, chest up, and push through your heels. After that, a thirty second rest, then lunges for one minute. You are doing great, keep going.';

// Names and made-up words that are likely missing from the US English dictionary.
const UNKNOWN_WORDS =
  'Renew tag with Siobhan. Call Grzegorz about the Zylofex invoice. Then the Kettlebell Tabata block, and Pilates with Joaquin.';

type Engine = Awaited<ReturnType<typeof createTTS>>;

let engine: Engine | null = null;
let speakerId = 0;

export default function App() {
  const [status, setStatus] = useState('Model not loaded.');
  const [error, setError] = useState('');

  async function loadModel(folder: string, sid: number) {
    setError('');
    setStatus(`Loading ${folder}...`);
    try {
      await engine?.destroy();
      engine = null;
      const start = Date.now();
      engine = await createTTS({
        modelPath: assetModelPath(`models/${folder}`),
        modelType: 'kokoro',
        numThreads: 4,
      });
      const loadMs = Date.now() - start;
      speakerId = sid;
      setStatus(`${folder} loaded in ${loadMs} ms. Speaker id ${sid}.`);
    } catch (error) {
      setError(String(error));
      setStatus('Load failed.');
    }
  }

  async function speak(text: string) {
    setError('');
    if (!engine) {
      setError('Load the model first.');
      return;
    }
    setStatus('Generating...');
    try {
      const start = Date.now();
      const audio = await engine.generateSpeech(text, { sid: speakerId, speed: 1.0 });
      const generateMs = Date.now() - start;
      const audioSeconds = audio.samples.length / audio.sampleRate;
      const filePath = `${Paths.cache.uri.replace('file://', '')}/announcement.wav`;
      await saveAudioToFile(audio, filePath);
      const player = createAudioPlayer({ uri: `file://${filePath}` });
      player.play();
      setStatus(
        `Generated ${text.length} characters in ${generateMs} ms. Audio length ${audioSeconds.toFixed(1)} s.`,
      );
    } catch (error) {
      setError(String(error));
      setStatus('Generation failed.');
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Kokoro on Android spike</Text>
      <Button title="Load model: Kokoro v1.0 fp32, dictionary only" onPress={() => loadModel('kokoro-v1_0', 3)} />
      <Button title="Speak announcement" onPress={() => speak(ANNOUNCEMENT)} />
      <Button title="Speak unknown words" onPress={() => speak(UNKNOWN_WORDS)} />
      <Text>{status}</Text>
      <Text style={styles.error}>{error}</Text>
      <Text>{ANNOUNCEMENT}</Text>
      <Text>{UNKNOWN_WORDS}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 64, gap: 16 },
  title: { fontSize: 20, fontWeight: 'bold' },
  error: { color: 'red' },
});
