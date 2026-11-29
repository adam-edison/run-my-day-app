# Spike test: DR-0004, Expo web build works offline

Question: does one screen of the Expo web build, with a service worker, still load with the network off after one online visit?

## Setup

Run these from the repository root. They open the spike branch in its own folder next to the repository, so this sheet on main stays open. When you are done, go back to the repository root and run `git worktree remove ../spike-dr-0004`.

```
git worktree add ../spike-dr-0004 spike/dr-0004-expo-offline-web
cd ../spike-dr-0004
cd spikes/expo-offline-web
npm ci
npm run serve-web
```

The build is served at http://localhost:8099.

## Steps

1. Open http://localhost:8099 in Chrome. The page shows "Run My Day spike: offline OK" and a ticking clock.
2. Reload once while online.
3. In DevTools, open Application, then Service Workers. Check that `sw.js` shows as activated and running.
4. In DevTools, open Network and set throttling to "Offline".
5. Reload the page.
6. Optional: stop the `serve` process, then reload again.

## Pass condition

After step 5, the page still shows "Run My Day spike: offline OK" and a ticking clock. The Network tab lists the files as served by "(ServiceWorker)". After step 6, the page still loads.

## Known limits

- The service worker has no update flow. It does not show that new files replace stale cached ones.

## Result

- Date:
- Browser and version:
- Step 3, service worker activated (yes / no):
- Step 5, page loads offline (yes / no):
- Step 6, page loads with the server stopped (yes / no / skipped):
- Pass or fail:
- Notes:
