const HEARD_LEVEL = 0.01;
const WARM_UP_TEXT = 'Ready';

let voice = null;
let voiceName = '';

globalThis.addEventListener('message', async ({ data }) => {
  try {
    const answer = data.type === 'open' ? await openVoice(data) : await speak(data.text);
    globalThis.postMessage(answer);
  } catch (error) {
    globalThis.postMessage({ type: 'failed', reason: String(error) });
  }
});

async function openVoice({ modelFolder, runtimeFolder, voice: name }) {
  const { KokoroTTS, env } = await import(`/speech/${runtimeFolder}/kokoro.web.js`);
  env.wasmPaths = `/speech/${runtimeFolder}/`;
  voiceName = name;
  const load = device =>
    KokoroTTS.from_pretrained(modelFolder, {
      dtype: 'fp32',
      device,
      progress_callback: createProgressReport(),
    });

  if (await hasGraphicsChip()) {
    voice = await load('webgpu').catch(() => null);
  }

  if (voice === null || !(await isVoiceHeard())) {
    voice = await load('wasm');
    await speak(WARM_UP_TEXT);
  }

  return { type: 'opened' };
}

async function hasGraphicsChip() {
  const adapter = await globalThis.navigator.gpu?.requestAdapter().catch(() => null);
  return Boolean(adapter);
}

async function isVoiceHeard() {
  try {
    const { samples } = await speak(WARM_UP_TEXT);
    return samples.some(sample => Math.abs(sample) >= HEARD_LEVEL);
  } catch {
    return false;
  }
}

async function speak(text) {
  const { audio, sampling_rate: samplesPerSecond } = await voice.generate(text, {
    voice: voiceName,
  });
  return { type: 'spoken', samples: audio, samplesPerSecond };
}

function createProgressReport() {
  let shownPercent = -1;

  return ({ status, file, loaded, total }) => {
    if (status !== 'progress' || !file.endsWith('.onnx')) {
      return;
    }

    const percent = Math.floor((loaded / total) * 100);

    if (percent > shownPercent) {
      shownPercent = percent;
      globalThis.postMessage({ type: 'downloaded', loadedBytes: loaded, totalBytes: total });
    }
  };
}
