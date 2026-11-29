# Spike test: DR-0022, Web Audio clock timing and kokoro-js announcements

Questions:

- A. Do sounds scheduled on the Web Audio clock play within 100 milliseconds of their start mark while the tab is hidden?
- B. Does kokoro-js generate a 200-character announcement before it is due, so it plays at its start mark?

## Known limits

- Metro cannot bundle kokoro-js. The web build failed with `Error: node_modules/onnxruntime-web/dist/ort.bundle.min.mjs:Invalid call at line 14: import(/*webpackIgnore:true*/e)`. The spike loads kokoro-js from `https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js` at run time instead. Test B needs internet and does not show that announcements work offline.
- The app requests the model type `q8f16`, which DR-0022 picks. The kokoro-js README lists only fp32, fp16, q8, q4, and q4f16. If loading fails, change it to `"q8"` in `App.tsx`.

## Setup

Run these from the repository root. They open the spike branch in its own folder next to the repository, so this sheet on main stays open. When you are done, go back to the repository root and run `git worktree remove ../spike-dr-0022`.

```
git worktree add ../spike-dr-0022 spike/dr-0022-web-audio-timing
cd ../spike-dr-0022
cd spikes/web-audio-timing
npm ci
npm run web
```

Open http://localhost:8091 in Chrome.

## Test A: clicks in a hidden tab

1. Press "A. Start clicks". It schedules 30 clicks, 4 seconds apart, about 2 minutes in total.
2. Within a few seconds, switch to another tab or minimize the window. Leave it hidden for at least 1 minute.
3. Come back and open the DevTools console. Each click logs a line with "output vs wall clock", "late at schedule", "hidden", and the running maximum.

Pass condition: "Largest click difference" on screen is under 100 ms. The console lines with `hidden=true` are under 100 ms. By ear, the clicks keep an even 4-second beat while hidden.

## Test B: announcement generated before its start mark

1. Press "B0. Load model". The first time, it downloads about 86 MB. The screen shows the load time.
2. Press "B. Generate announcement, play in 10 s".
3. Read the generation time, the time "to spare", and the audio length on screen.

Pass condition: "to spare" is positive, and the speech starts about 10 seconds after the press.

## Result

- Date:
- Browser and version:
- Test A, largest click difference (ms):
- Test A, largest difference while hidden (ms):
- Test A, even beat by ear (yes / no):
- Test B, model type that loaded (q8f16 / q8 / other):
- Test B, model load time (ms):
- Test B, generation time (ms):
- Test B, time to spare (ms):
- Pass or fail:
- Notes:
