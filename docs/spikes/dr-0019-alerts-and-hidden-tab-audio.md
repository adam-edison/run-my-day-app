# Spike test: DR-0019, alerts for block starts and audio in a hidden tab

Questions:

- A. On a phone, does a scheduled alert fire about 1 minute after a button press, and does tapping it open the app to the block screen?
- B. In the Expo web build, does audio keep playing while the tab is hidden?

## Known limits

- DR-0019 picks AlarmKit on iOS and exact alarms on Android. Expo has no module for either, so this spike uses `expo-notifications` with a scheduled date. It does not test a true exact alarm or AlarmKit.
- The app asks for notification permission only, not the Android exact alarm permission, so the alert may fire a little late.
- Test A does not run in Expo Go. Expo Go 58 fails every Android notification channel call with "NullPointerException: Attempt to invoke virtual method 'java.lang.Class java.lang.Object.getClass()' on a null object reference" (expo/expo issue #53907). Test A runs in a development build: the spike built as its own Android app.

## Setup

Run these from the repository root. They open the spike branch in its own folder next to the repository, so this sheet on main stays open. When you are done, go back to the repository root and run `git worktree remove ../spike-dr-0019`.

You need Node and npm, the Android SDK and a Java JDK (both come with Android Studio), an Android phone with USB debugging turned on, a USB cable, and a browser.

```
git worktree add ../spike-dr-0019 spike/dr-0019-alerts-and-hidden-tab-audio
cd ../spike-dr-0019
cd spikes/alerts-and-hidden-tab-audio
npm ci
```

- Test A: point the build at Android Studio's Java and the Android SDK, in the same terminal:

  ```
  export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
  export ANDROID_HOME="$HOME/Library/Android/sdk"
  ```

  Then connect the phone by USB and run `npm run android`. It builds the app, installs it on the phone, and starts the dev server. The first build takes several minutes. The app is called "alerts-and-hidden-tab-audio" on the phone.
- Test B: run `npm run web`. The web version opens at http://localhost:8081.

To turn on USB debugging: in Settings, open About phone, then Software information, and tap Build number 7 times. Then open Developer options and turn on USB debugging. When the phone asks, allow the computer.

## Test A: alert opens the block screen (Android)

1. Press "Schedule alert in 1 minute" and allow notifications. A popup shows when the alert will fire. If scheduling fails, a popup shows the error.
2. Lock the phone. For a cold start, also swipe the app away.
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
