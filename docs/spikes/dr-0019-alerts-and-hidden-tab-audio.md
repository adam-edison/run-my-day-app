# Spike test: DR-0019, alerts for block starts and audio in a hidden tab

Questions:

- A. On a phone, does a scheduled alert fire about 1 minute after a button press, and does tapping it open the app to the block screen?
- B. In the Expo web build, does audio keep playing while the tab is hidden?

## Known limits

- DR-0019 picks AlarmKit on iOS and exact alarms on Android. Expo has no module for either, so this spike uses `expo-notifications` with a scheduled date. It does not test a true exact alarm or AlarmKit.
- The app asks for notification permission only, not the Android exact alarm permission, so the alert may fire a little late.

## Setup

Run these from the repository root. They open the spike branch in its own folder next to the repository, so this sheet on main stays open. When you are done, go back to the repository root and run `git worktree remove ../spike-dr-0019`.

You need Node and npm, the Expo Go app from the Play Store on an Android phone, and a browser. The phone must be on the same Wi-Fi network as the computer.

```
git worktree add ../spike-dr-0019 spike/dr-0019-alerts-and-hidden-tab-audio
cd ../spike-dr-0019
cd spikes/alerts-and-hidden-tab-audio
npm ci
npm start
```

`npm start` starts the Expo dev server and prints a QR code in the terminal. One server serves both tests:

- Test A runs on the phone. Open Expo Go and scan the QR code. The app loads on the phone.
- Test B runs in the browser. Press `w` in the same terminal. The web version opens at http://localhost:8081.

If Expo Go shows an `expo-notifications` error, the fallback is a development build with `npx expo run:android`, which needs Android Studio.

## Test A: alert opens the block screen (Android)

1. Press "Schedule alert in 1 minute" and allow notifications. A popup shows when the alert will fire.
2. Lock the phone. For a cold start, also swipe Expo Go away.
3. Wait about 60 seconds.
4. Tap the notification "Morning starts now / Tap to open the block".

Pass condition: the notification appears about 60 seconds after step 1, and tapping it opens the app straight to the screen "Block: Morning".

## Test B: audio in a hidden tab (Chrome)

1. Click "Start looping tone". A 440 Hz beep plays once per second.
2. Switch to another tab for at least 1 minute.
3. Come back and click "Stop tone".

Pass condition: the beeping keeps going without gaps while the tab is hidden.

## Result

- Date:
- Phone model and Android versions: 
  - Samsung Galaxy S10+ on Android 12
  - Samsung Galaxy S22 on Android 16

- Browser and version: Brave v1.100.58

- Test A, seconds from press to alert:
- Test A, tapping opens "Block: Morning" (yes / no):
- Test A, cold start tried (yes / no):
- Test B, beeping continues while hidden (yes / no):
- Pass or fail:
- Notes:
