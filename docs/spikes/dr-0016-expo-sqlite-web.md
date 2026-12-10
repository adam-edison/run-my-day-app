# Spike test: DR-0016, expo-sqlite and Drizzle in the Expo web build

Question: in the Expo web build, is a task saved with expo-sqlite still listed after a reload with the network off, and do Drizzle queries on expo-sqlite run?

## Setup

Run these from the repository root. They open the spike branch in its own folder next to the repository, so this sheet on main stays open. When you are done, go back to the repository root and run `git worktree remove ../spike-dr-0016`.

```
git worktree add ../spike-dr-0016 spike/dr-0016-expo-sqlite-web
cd ../spike-dr-0016
cd spikes/expo-sqlite-web
npm ci
npm run spike
```

`npm run spike` exports the web build, generates the service worker, and serves the files at http://localhost:8099.

## Steps

1. Open http://localhost:8099 in Chrome.
2. Type "Stretch" and click "Add task".
3. Reload the page.
4. In DevTools, open Application, then Service Workers. Check that `sw.js` shows as activated.
5. In DevTools, open Network and set throttling to "Offline".
6. Reload the page.
7. Optional: while still offline, add the task "Walk", then reload again.

## Pass condition

- After step 2, "Stretch" is listed.
- After step 3, "Stretch" is still listed.
- After step 6, the page loads and "Stretch" is still listed.
- After step 7, both "Stretch" and "Walk" are listed.

## Known limits

- On web, expo-sqlite runs SQLite in a web worker. `openDatabaseSync()` at page load throws "The SQLite web worker has not finished loading", so the spike awaits `openDatabaseAsync()` once before any query.
- Workbox skips files under a `node_modules` path by default. The SQLite wasm file is exported under `dist/assets/node_modules/expo-sqlite/`, so `workbox-config.js` sets `globIgnores: []` to cache it.

## Conclusion

Loading the app offline is not enough. Tasks, history, and changes waiting to sync must be stored on the device. expo-sqlite is a database inside the app, and on the web it runs inside the browser.

This test showed that a task added in the web build is saved, is still there after a reload, and is still there with the network off. More tasks can be added offline. Drizzle queries run on top of expo-sqlite, so the same style of query code works on devices and on the server. Keeping all data in a database on each device and syncing it later works on the web. DR-0016 is accepted.

## Result

- Date: 2026-11-29
- Browser and version: Brave 1.100.58
- Step 2, task listed (yes / no): yes
- Step 3, task listed after reload (yes / no): yes
- Step 6, page loads offline with the task listed (yes / no): yes
- Step 7, both tasks listed (yes / no / skipped): yes
- Pass or fail: pass
- Notes: The first build showed a blank screen, because `openDatabaseSync()` ran before the SQLite web worker had loaded. After the change to `openDatabaseAsync()`, every step passed.
