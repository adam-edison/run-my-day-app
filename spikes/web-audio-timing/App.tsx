import { useRef, useState } from "react";
import { Button, ScrollView, Text, View } from "react-native";
import type { KokoroTTS } from "kokoro-js";

// Metro cannot bundle onnxruntime-web (dynamic import of a variable), so the
// kokoro-js web build is served by this app from public/ and loaded at run time.
// The service worker in public/sw.js answers the model requests to Hugging Face
// with the copies in public/hf/, so nothing loads from an outside server.
const KOKORO_URL = "/kokoro/kokoro.web.js";
const ONNX_RUNTIME_PATH = "/kokoro/";
const importAtRunTime = new Function("url", "return import(url)") as (url: string) => Promise<typeof import("kokoro-js")>;

if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js");
}

function serviceWorkerIsReady(): boolean {
  return navigator.serviceWorker.controller !== null;
}

const CLICK_INTERVAL_S = 4;
const CLICK_COUNT = 30;
const LOOKAHEAD_S = 3;
const TIMER_MS = 250;
const SPEECH_DELAY_S = 10;
const ANNOUNCEMENT =
  "Squats, one minute. Keep your feet flat and your back straight. Breathe out on the way up. After this step comes a short rest, then lunges for one minute, then a plank for thirty seconds to finish.";

let audioContext: AudioContext | null = null;

function getContext(): AudioContext {
  if (!audioContext) audioContext = new AudioContext();
  void audioContext.resume();
  return audioContext;
}

function playClick(context: AudioContext, when: number, onEnded: () => void) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = 1000;
  gain.gain.value = 0.3;
  oscillator.connect(gain).connect(context.destination);
  oscillator.onended = onEnded;
  oscillator.start(when);
  oscillator.stop(when + 0.03);
}

export default function App() {
  const [lines, setLines] = useState<string[]>([]);
  const [maxClickErrorMs, setMaxClickErrorMs] = useState(0);
  const [speechStatus, setSpeechStatus] = useState("");
  const ttsRef = useRef<KokoroTTS | null>(null);

  function log(line: string) {
    console.log(line);
    setLines((previous) => [line, ...previous].slice(0, 60));
  }

  function startClicks() {
    const context = getContext();
    const startContext = context.currentTime + 1;
    const startPerformance = performance.now() + 1000;
    let next = 0;
    let maxError = 0;
    setMaxClickErrorMs(0);

    const measure = (index: number, scheduled: number, lateAtCallMs: number) => () => {
      const stamp = context.getOutputTimestamp();
      const contextTime = stamp.contextTime ?? 0;
      const performanceTime = stamp.performanceTime ?? 0;
      const actualPerformance = performanceTime - (contextTime - scheduled) * 1000;
      const expectedPerformance = startPerformance + index * CLICK_INTERVAL_S * 1000;
      const driftMs = actualPerformance - expectedPerformance;
      const errorMs = Math.max(Math.abs(driftMs), lateAtCallMs);
      maxError = Math.max(maxError, errorMs);
      setMaxClickErrorMs(maxError);
      log(
        `click ${index}: scheduled ${scheduled.toFixed(3)} s, output vs wall clock ${driftMs.toFixed(1)} ms, late at schedule ${lateAtCallMs.toFixed(1)} ms, hidden=${document.hidden}, max ${maxError.toFixed(1)} ms`,
      );
    };

    const timer = setInterval(() => {
      while (next < CLICK_COUNT && startContext + next * CLICK_INTERVAL_S < context.currentTime + LOOKAHEAD_S) {
        const scheduled = startContext + next * CLICK_INTERVAL_S;
        const lateAtCallMs = Math.max(0, (context.currentTime - scheduled) * 1000);
        playClick(context, scheduled, measure(next, scheduled, lateAtCallMs));
        next += 1;
      }
      if (next >= CLICK_COUNT) clearInterval(timer);
    }, TIMER_MS);
    log(`started ${CLICK_COUNT} clicks every ${CLICK_INTERVAL_S} s`);
  }

  async function loadModel(device: "wasm" | "webgpu" = "wasm") {
    if (!serviceWorkerIsReady()) {
      setSpeechStatus("service worker not active yet: reload the page, then load the model");
      return;
    }
    const dtype = device === "webgpu" ? "fp32" : "q8";
    const startMs = performance.now();
    setSpeechStatus(`loading model (${device}, ${dtype})...`);
    const kokoro = await importAtRunTime(KOKORO_URL);
    kokoro.env.wasmPaths = ONNX_RUNTIME_PATH;
    ttsRef.current = await kokoro.KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
      dtype,
      device,
    });
    const loadMs = performance.now() - startMs;
    setSpeechStatus(`model (${device}, ${dtype}) loaded in ${loadMs.toFixed(0)} ms`);
    log(`model (${device}, ${dtype}) loaded in ${loadMs.toFixed(0)} ms`);
  }

  async function loadModelOrShowError(device: "wasm" | "webgpu") {
    try {
      await loadModel(device);
    } catch (error) {
      setSpeechStatus(`model load failed: ${error}`);
    }
  }

  async function announce() {
    const context = getContext();
    if (!ttsRef.current) await loadModel();
    const tts = ttsRef.current as KokoroTTS;
    const dueAt = context.currentTime + SPEECH_DELAY_S;
    const startMs = performance.now();
    const raw = await tts.generate(ANNOUNCEMENT, { voice: "af_heart" });
    const generationMs = performance.now() - startMs;
    const buffer = context.createBuffer(1, raw.audio.length, raw.sampling_rate);
    buffer.copyToChannel(raw.audio as Float32Array<ArrayBuffer>, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    const leadMs = (dueAt - context.currentTime) * 1000;
    source.start(dueAt);
    const status = `${ANNOUNCEMENT.length} chars generated in ${generationMs.toFixed(0)} ms, scheduled with ${leadMs.toFixed(0)} ms to spare (negative = late), audio ${buffer.duration.toFixed(1)} s`;
    setSpeechStatus(status);
    log(status);
  }

  return (
    <View style={{ padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 20 }}>Web Audio timing spike</Text>
      <Button title="A. Start clicks" onPress={startClicks} />
      <Text style={{ fontSize: 18 }}>Largest click difference: {maxClickErrorMs.toFixed(1)} ms</Text>
      <Button title="B0. Load model: WebAssembly, q8" onPress={() => void loadModelOrShowError("wasm")} />
      <Button title="B0. Load model: WebGPU, fp32" onPress={() => void loadModelOrShowError("webgpu")} />
      <Button title="B. Generate announcement, play in 10 s" onPress={() => void announce()} />
      <Text>{speechStatus}</Text>
      <ScrollView style={{ height: 400 }}>
        {lines.map((line, index) => (
          <Text key={index} style={{ fontFamily: "monospace", fontSize: 12 }}>
            {line}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}
