# Spike test: DR-0022, Web Audio clock timing and kokoro-js announcements

Questions:

- A. Do sounds scheduled on the Web Audio clock play within 100 milliseconds of their start mark while the tab is hidden?
- B. Does kokoro-js generate a 200-character announcement before it is due, so it plays at its start mark?

## Known limits

- Metro cannot bundle kokoro-js. The web build failed with `Error: node_modules/onnxruntime-web/dist/ort.bundle.min.mjs:Invalid call at line 14: import(/*webpackIgnore:true*/e)`. The app serves kokoro-js itself instead: `npm run web` copies `kokoro.web.js` and the ONNX runtime files from `node_modules` into `public/kokoro/`, and the app loads them from its own address at run time.
- kokoro-js loads the model and the voice from fixed Hugging Face addresses, and `kokoro.web.js` exposes no setting to change them. `npm run web` downloads the model files once into `public/hf/`. The service worker in `public/sw.js` answers each request to `huggingface.co` with the copy the app serves. No request leaves for an outside server.
- kokoro-js has no `q8f16` model type, which DR-0022 picks. The spike uses `q8`, an 88 MB model file.
- The service worker must control the page before the model loads. On the first visit, reload the page once.

## Setup

Run these from the repository root. They open the spike branch in its own folder next to the repository, so this sheet on main stays open. When you are done, go back to the repository root and run `git worktree remove ../spike-dr-0022`.

```
git worktree add ../spike-dr-0022 spike/dr-0022-web-audio-timing
cd ../spike-dr-0022
cd spikes/web-audio-timing
npm ci
npm run web
```

`npm run web` copies kokoro-js and downloads the model files the first time, about 89 MB, then starts the dev server. Open http://localhost:8091 in the browser.

## Test A: clicks in a hidden tab

1. Press "A. Start clicks". It schedules 30 clicks, 4 seconds apart, about 2 minutes in total.
2. Within a few seconds, switch to another tab or minimize the window. Leave it hidden for at least 1 minute.
3. Come back and open the DevTools console. Each click logs a line with "output vs wall clock", "late at schedule", "hidden", and the running maximum.

Pass condition: "Largest click difference" on screen is under 100 ms. The console lines with `hidden=true` are under 100 ms. By ear, the clicks keep an even 4-second beat while hidden.

## Test B: announcement generated before its start mark

1. Reload the page once, so the service worker controls it.
2. Open the DevTools Network tab, and clear it.
3. Press "B0. Load model: WebGPU, fp32". The screen shows the load time. If it says the service worker is not active yet, reload and press it again. To compare, reload the page and use "B0. Load model: WebAssembly, q8" for a second run.
4. Press "B. Generate announcement, play in 10 s".
5. Read the generation time, the time "to spare", and the audio length on screen.
6. In the Network tab, check the address of every request.

Pass condition: "to spare" is positive, and the speech starts about 10 seconds after the press. No request goes to `cdn.jsdelivr.net`. Requests to `huggingface.co` show as served by "(ServiceWorker)".

## Conclusion

Run My Day guides a run with sounds and spoken announcements, and each one has to start on its exact mark. In a web browser, a tab you are not looking at gets its timers slowed down. Test A showed that sounds scheduled on the browser's audio clock still play on time in a hidden tab. Every click landed 58 ms after its mark, the same 58 ms every time, with no drift over 2 minutes. That fixed delay is the audio output's own lag, so the timing holds.

Test B checked whether the browser can make the spoken announcements itself, with the Kokoro voice model. On the computer's processor through WebAssembly, it took 19 seconds to make 12 seconds of speech, which is too slow. On the graphics chip through WebGPU, it took under 3 seconds, which is well in time. The app serves the Kokoro code and the model from its own build, so it does not depend on an outside server. DR-0022 is accepted, with the web build using WebGPU.

## Result

- Date: 2026-11-29
- Browser and version: Brave 1.100.58
- Test A, largest click difference (ms): 58.4
- Test A, largest difference while hidden (ms): 58.4
- Test A, even beat by ear (yes / no): yes
- Test B, WebAssembly q8: load time (ms), generation time (ms), time to spare (ms): 828, 19,232, -9,232
- Test B, WebGPU fp32: load time (ms), generation time (ms), time to spare (ms): 1,230, 2,695, 7,333
- Test B, any request to an outside server (yes / no): no. After the site data was cleared, the model and voice requests to huggingface.co were all served by the service worker, and no request went to cdn.jsdelivr.net.
- Pass or fail: test A pass; test B pass with WebGPU fp32, fail with WebAssembly q8
- Notes:
  - Every click in test A was 58.1 to 58.4 ms from its start mark, hidden or not. The difference stayed constant across 2 minutes, so it is the audio output's fixed delay, not drift.
  - Test B generated a 197-character announcement with 11.9 s of audio. WebAssembly q8 took longer than the audio itself. WebGPU fp32 was about 7 times faster.
  - The model was served from the app's own dev server, so the load times do not include a download over the internet.
  - Each WebGPU model load logs the ONNX runtime warning "Some nodes were not assigned to the preferred execution providers". The runtime runs a few shape-related steps on the processor on purpose, for speed. The warning does not affect the result.
