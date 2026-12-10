# DR-0088: Kokoro on the Device for Announcements

**Status:** Accepted  
**Date:** 2026-12-05  
**Spikes:** web spike passed on 2026-11-29, tag `spike/dr-0022-web-tested`. Phone spike failed its generation time limit on 2026-11-29 and was accepted with announcements generated ahead of time, tag `spike/dr-0022-phone-tested`.

## Context and Problem Statement

Announcements are spoken text built from templates at run time, such as "Squats, 1 minute." Run My Day works fully offline, and each sound is scheduled ahead on the Web Audio clock (DR-0022). How is the speech for announcements made?

## Considered Options

- The Kokoro-82M v1.0 model at fp32 precision on the device
- The Web Speech API

## Decision Outcome

Chosen option: "The Kokoro-82M v1.0 model at fp32 precision on the device", because its output is audio that the Web Audio clock can schedule, and it runs on the device, so it works offline.

### Consequences

- Good, because all voices of the model ship together, so the voice can be a user preference.
- Good, because in the spikes, the model generated speech faster than the speech plays, on the web with WebGPU and on the test phones.
- Good, because the web app serves kokoro-js, the ONNX runtime files, the model, and the voices itself, so no file comes from an outside server. The service worker keeps these files for offline use.
- Bad, because generation on the test phones takes almost as long as the speech, so announcements are generated ahead of time and kept in a cache.
- Bad, because the model is a large download on the web on first use.
- Bad, because on phones the model is too large for the base download. An asset pack delivers the model, its US English dictionary, and the espeak-ng data: a Google Play asset pack on Android, and an Apple-hosted asset pack on iOS. The app stores deliver the asset packs, so the Run My Day server sends no model files to phones.
- Bad, because no Expo plugin for Apple-hosted asset packs was found, so the iOS setup needs native code of our own.
- Bad, because espeak-ng, which turns words missing from the dictionary into speech sounds, is licensed GPL-3.0. The built apps are distributed under GPL-3.0 terms, while the source stays MIT.
- Bad, because the iOS App Store needs a legal check of the GPL-3.0 license before the first submission.
- Bad, because if an app store refuses the GPL-3.0 license, the phones drop the espeak-ng data and use only the US English dictionary. Some names, such as Pilates, then sound wrong.

## Pros and Cons of the Options

### The Kokoro-82M v1.0 model at fp32 precision on the device

- Good, because Kokoro takes text in and gives audio out.

### The Web Speech API

- Bad, because it speaks an utterance when the utterance reaches the front of a queue, so it cannot be scheduled at an exact time.
- Bad, because its output cannot be captured as audio.
- Bad, because only local voices work offline.

## Assumptions

- Apple hosts Apple-hosted asset packs and delivers them to apps from TestFlight and the App Store. Not confirmed word for word in official sources as of 2026-11-30.
- The output of the Web Speech API cannot be captured as audio. Not found in official sources as of 2026-12-05.

## Sources

### [kokoro.js README](https://github.com/hexgrad/kokoro/blob/main/kokoro.js/README.md)

Retrieved 2026-11-27.

- Kokoro takes text in and gives audio out.

  > Kokoro is a frontier TTS model for its size of 82 million parameters (text in/audio out).

### [Web Speech API specification](https://webaudio.github.io/web-speech-api/)

Retrieved 2026-11-27.

- The Web Speech API adds an utterance to a queue and cannot schedule it at an exact time.

  > This method appends the SpeechSynthesisUtterance object utterance to the end of the queue …

- Only local voices work offline.

  > This attribute is true for voices supplied by a local speech synthesizer, and is false for voices supplied by a remote speech synthesizer service.

### [Optimize your app's size and stay within Google Play app size limits](https://support.google.com/googleplay/android-developer/answer/9859372)

Retrieved 2026-11-30.

- Google Play limits the size of the base module, and allows larger asset packs.

  > | Base module | 500MB |

  > | Individual asset packs | 1.5GB |
