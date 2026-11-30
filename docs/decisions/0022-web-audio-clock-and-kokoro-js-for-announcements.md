# DR-0022: Web Audio Clock and Kokoro for Announcements

**Status:** Accepted  
**Date:** 2026-11-27  
**Spikes:** passed on 2026-11-29, tags `spike/dr-0022-web-tested` and `spike/dr-0022-phone-tested`

## Context

Requirement: the first sound of each step plays within 100 milliseconds of the moment the step is due to start, with no drift over a run.

Announcements are spoken text built from templates at run time, such as "Squats, 1 minute." Run My Day works fully offline.

Chrome checks the timers of a hidden tab once per second.

The Web Audio clock schedules playback to the sample. An AudioContext created before a user gesture starts in the suspended state.

## Decision

Timing:

* Every sound is scheduled ahead on the Web Audio clock.
* A timer loop schedules each sound that falls inside a lookahead window. Sounds are never started directly by a timer.
* The lookahead is long enough to cover hidden-tab timer throttling.
* The AudioContext is started by a user gesture, such as pressing Start.

Speech:

* The Kokoro-82M v1.0 model at fp32 precision generates each announcement on the device, on phones and on the web.
* Announcements are generated ahead of time and kept in a cache. The cache size is set at implementation.
* All voices of the model ship together, so the voice can be a user preference.
* espeak-ng turns words that are missing from the model's dictionary into speech sounds.

Web:

* kokoro-js runs the model on WebGPU.
* The app serves kokoro-js, the ONNX runtime files, the model, and the voices itself. No file is loaded from an outside server.
* The service worker keeps these files for offline use.

Phones:

* react-native-sherpa-onnx runs the sherpa-onnx build of the Kokoro v1.0 model.
* The model, its US English dictionary, and the espeak-ng data are bundled inside the app.
* If an app store refuses espeak-ng's GPL-3.0 license, the phones drop the espeak-ng data and use only the US English dictionary.

Example: a posture held for 4 seconds is looped. When the block starts, the step start announcement is generated and cached. A few seconds before each loop, the cached announcement is scheduled on the Web Audio clock. Each loop's first sound plays on its 4-second mark, with the tab hidden.

## Alternatives Considered

The Web Speech API, rejected:

* It speaks an utterance when it reaches the front of a queue, and cannot be scheduled at an exact time.
* Its output cannot be captured as audio.
* Only local voices work offline.

Starting sounds directly from a timer, rejected:

* A hidden tab's timers are checked once per second.

## Rationale

* The Web Audio clock schedules playback to the sample.
* A hidden tab's timers run once per second. A lookahead window longer than that keeps each sound scheduled before it is due.
* kokoro-js output is audio that the Web Audio clock can schedule.
* Speech is generated on the device, so it works offline.

## Consequences

* In a hidden tab, every scheduled sound played 58.1 to 58.4 ms after its start mark, with no drift over 2 minutes.
* On the web, WebGPU generates a 197-character announcement with 11.9 s of audio in 2.7 s. WebAssembly took 19.2 s, longer than the speech.
* On both test phones, generating a 198-character announcement takes about 10 s for about 12 to 14 s of speech. Announcements cannot be generated just before they are due.
* On the web, the fp32 model is a 326 MB download on first use.
* On phones, the model makes the app about 310 MB larger. The first model load takes about 15 s with espeak-ng data, and about 3 s without it.
* kokoro-js has no q8f16 model type. The int8 build of Kokoro v0.19 was twice as slow as v1.0 fp32 on the phones and sounded worse.
* Metro cannot bundle kokoro-js, because onnxruntime-web loads one of its parts with a dynamic import. The app serves the ready-made `kokoro.web.js` file from its own build.
* kokoro-js loads the model and the voices from fixed Hugging Face addresses. The service worker answers those requests with the app's own copies.
* espeak-ng is licensed GPL-3.0. The built apps are distributed under GPL-3.0 terms, while the source stays MIT. The iOS App Store needs a legal check before the first submission.
* Without espeak-ng, words missing from the dictionary are still spoken, but some names, such as Pilates and Joaquin, sound wrong.

## Sources

### [AudioBufferSourceNode: start() method - MDN](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/start)

Retrieved 2026-11-27.

- Fact: A sound is scheduled ahead on the Web Audio clock.
  > "The time, in seconds, at which the sound should begin to play, in the same time coordinate system used by the AudioContext."

### [Web Audio API specification](https://webaudio.github.io/web-audio-api/)

Retrieved 2026-11-27.

- Fact: The Web Audio clock schedules playback to the sample.
  > "Sample-accurate scheduled sound playback"

### [A tale of two clocks | web.dev](https://web.dev/articles/audio-scheduling)

Retrieved 2026-11-27.

- Fact: A timer loop schedules sounds ahead on the Web Audio clock.
  > "The Web Audio API exposes access to the audio subsystem's hardware clock."
  > "A good place to start is probably 100ms of "lookahead" time, with intervals set to 25ms."

### [Heavy throttling of chained JS timers beginning in Chrome 88](https://developer.chrome.com/blog/timer-throttling-in-chrome-88)

Retrieved 2026-11-27.

- Fact: Chrome checks the timers of a hidden tab once per second.
  > "The browser will check timers in this group once per second."

### [Autoplay policy in Chrome](https://developer.chrome.com/blog/autoplay)

Retrieved 2026-11-27.

- Fact: The AudioContext is started by a user gesture.
  > "If an AudioContext is created before the document receives a user gesture, it will be created in the "suspended" state, and you will need to call resume() after the user gesture."

### [Web Speech API specification](https://webaudio.github.io/web-speech-api/)

Retrieved 2026-11-27.

- Fact: The Web Speech API adds an utterance to a queue and cannot schedule it at an exact time.
  > "This method appends the SpeechSynthesisUtterance object utterance to the end of the queue"
- Fact: Only local voices work offline.
  > "This attribute is true for voices supplied by a local speech synthesizer, and is false for voices supplied by a remote speech synthesizer service."

### [kokoro.js README](https://github.com/hexgrad/kokoro/blob/main/kokoro.js/README.md)

Retrieved 2026-11-27.

- Fact: kokoro-js generates speech as audio in the browser.
  > "Kokoro is a frontier TTS model for its size of 82 million parameters (text in/audio out)."

### [onnx-community/Kokoro-82M-v1.0-ONNX files](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/tree/main/onnx)

Retrieved 2026-11-27.

- Fact: The q8f16 model is an 86 MB download.
  > "model_q8f16.onnx" "86 MB"
