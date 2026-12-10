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

## Conclusion

A block can be due while Run My Day is not open. A phone app in the background runs no code, so the app cannot start the block by itself. DR-0019 shows an alert at the block start instead, and tapping the alert opens the app into the block. In a web browser, a tab that stays open but hidden has to keep the block's audio going.

Test A showed that an alert scheduled on the phone appears on time, 1 minute after scheduling, on Android 12 and Android 16. Tapping it opens the app straight to the block screen. Test B showed that audio keeps playing without gaps in a hidden browser tab. Both trials that DR-0019 names passed, and DR-0019 is accepted.

Three parts of DR-0019 were not tested. The alert was a scheduled notification from `expo-notifications`, not an Android exact alarm. iOS and AlarmKit were not tested. The alert cannot be tested in Expo Go 58, because Expo Go fails every Android notification channel call. It was tested in a development build, which is the kind of app Run My Day ships.

## Result

- Date: 2026-11-29
- Phone model and Android versions:
  - Samsung Galaxy S10+ (SM-G975U) on Android 12
  - Samsung Galaxy S22 (SM-S901U1) on Android 16
- Browser and version: Brave 1.100.58
- Test A, seconds from press to alert: about 60, on both phones
- Test A, tapping opens "Block: Morning" (yes / no): yes, on both phones
- Test A, cold start tried (yes / no): not reported
- Test B, beeping continues while hidden (yes / no): yes
- Pass or fail: pass
- Notes:
  - In Expo Go 58, the Android 16 phone failed with "NullPointerException: Attempt to invoke virtual method 'java.lang.Class java.lang.Object.getClass()' on a null object reference" on `setNotificationChannelAsync`. The Android 12 phone failed the same call silently, so no alert was scheduled. Test A passed in a development build, installed over wireless debugging.
  - The first web run crashed, because `useLastNotificationResponse()` is not available on web. The web build now uses `App.web.tsx`, which has no notification calls.
