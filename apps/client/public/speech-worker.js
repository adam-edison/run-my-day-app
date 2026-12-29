const WARM_UP_TEXT = 'Ready';
const CHIP_MAKERS_WITH_RIGHT_SPEECH = ['apple'];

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
  const load = async device => {
    voice = await KokoroTTS.from_pretrained(modelFolder, {
      dtype: 'fp32',
      device,
      progress_callback: createProgressReport(),
    });
    await speak(WARM_UP_TEXT);
  };

  if (await isGraphicsChipRight()) {
    await load('webgpu').catch(() => load('wasm'));
  } else {
    await load('wasm');
  }

  return { type: 'opened' };
}

async function isGraphicsChipRight() {
  const adapter = await globalThis.navigator.gpu?.requestAdapter().catch(() => null);
  return CHIP_MAKERS_WITH_RIGHT_SPEECH.includes(adapter?.info.vendor);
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
