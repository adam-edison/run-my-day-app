# DR-0019: Alerts for Block Starts When the App Is Not Open

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05  
**Spike:** passed on 2026-11-29, tag `spike/dr-0019-tested`

## Context and Problem Statement

A block can be due while the app is not open, and a suspended phone app or a closed browser tab runs no code. On iOS, silent push is not guaranteed, and on Android, starting a foreground service from the background has been restricted since Android 12. How does a block start when the app is not open?

## Considered Options

- An alert that opens the app into the block when tapped
- The block starts and plays audio by itself on phones
- A desktop app outside the browser

## Decision Outcome

Chosen option: "An alert that opens the app into the block when tapped", because phones and closed web tabs then behave the same.

### Consequences

- Good, because iOS uses AlarmKit and Android uses an exact alarm, and a phone alarm rings when the phone is locked and offline.
- Good, because alerts are scheduled on the phone from the last calendar read, so they work offline. When the calendar changes, the server sends a visible push, and the alert is rescheduled.
- Good, because an open web tab, even hidden, starts the block by itself, since a hidden Chrome tab's single timer fires at most 1 second late.
- Good, because a closed web tab gets a web push from the server at each block start, since a closed tab receives web push while Chrome is running.
- Bad, because an Android app that targets Android 13 or higher does not get the exact alarm permission at install, and the user or the system can revoke it. Setup opens the system "Alarms & reminders" screen to ask for it, and the app checks it each time it opens. Without the permission, the app shows only the request to grant it.
- Bad, because with Chrome fully quit, or the tab closed while offline, no web alert appears. No web API schedules a notification ahead of time.
- Bad, because alerts after a calendar change depend on the server reading the calendar.
- Bad, because Android notifications do not work in Expo Go 58, so alerts are built and tested in a development build.
- Bad, because Expo has no module for Android exact alarms or iOS AlarmKit, so both need native code of our own.
- Bad, because the spike tested only a standard scheduled notification that opened the app into the block. It did not test an Android exact alarm or AlarmKit.

## Pros and Cons of the Options

### An alert that opens the app into the block when tapped

- Good, because an AlarmKit alarm rings when the phone is silenced or in a Focus, and its button can open the app.
- Good, because an Android exact alarm fires when the app is not running and the phone is asleep.

### The block starts and plays audio by itself on phones

- Bad, because on iOS, silent push is not guaranteed, and background audio used only to stay awake is rejected in App Store review.
- Bad, because Android and iOS would behave differently.

### A desktop app outside the browser

- Bad, because it is outside the Expo stack.

## Assumptions

None.

## Sources

### [Configuring background execution modes - Apple Developer Documentation](https://developer.apple.com/documentation/xcode/configuring-background-execution-modes)

Retrieved 2026-11-27.

- A phone app in the background is suspended unless a background mode keeps it running.

  > Typically, an app is in a suspended state when it’s in the background.

### [Pushing background updates to your App - Apple Developer Documentation](https://developer.apple.com/documentation/usernotifications/pushing-background-updates-to-your-app)

Retrieved 2026-11-27.

- On iOS, silent push is not guaranteed and is throttled.

  > The system treats background notifications as low priority: you can use them to refresh your app’s content, but the system doesn’t guarantee their delivery. In addition, the system may throttle the delivery of background notifications if the total number becomes excessive.

### [App Review Guidelines - Apple Developer](https://developer.apple.com/app-store/review/guidelines/)

Retrieved 2026-11-27.

- Background audio used only to stay awake is rejected in App Store review.

  > Multitasking apps may only use background services for their intended purposes: VoIP, audio playback, location, task completion, local notifications, etc.

### [Restrictions on starting a foreground service from the background - Android Developers](https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start)

Retrieved 2026-11-27.

- On Android, starting a foreground service from the background has been restricted since Android 12.

  > Apps that target Android 12 (API level 31) or higher can't start foreground services while the app is running in the background, except for a few special cases.

### [Heavy throttling of chained JS timers beginning in Chrome 88 - Chrome for Developers](https://developer.chrome.com/blog/timer-throttling-in-chrome-88)

Retrieved 2026-11-27.

- In Chrome, a hidden tab's single timer fires at most 1 second late.

  > The _chain count_ is less than 5.
  >
  > The browser will check timers in this group once per **second**.

### [Push Notifications FAQ - web.dev](https://web.dev/articles/push-notifications-faq)

Retrieved 2026-11-27.

- A closed tab receives web push while Chrome is running.

  > This means the browser can have no windows open, and you'll still receive the push message in your service worker, because the browser in running in the background.

- With Chrome fully quit, no web alert appears.

  > The only time a push won't be received is when the browser is completely closed, i.e. not running at all (no marking).

### [Push API - Web APIs | MDN](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)

Retrieved 2026-11-27.

- A web push reaches the site's service worker when no tab is open.

  > whether or not the web app is in the foreground, or even currently loaded, on a user agent …
  >
  > The service worker will be started as necessary to handle incoming push messages …

### [Notification Triggers - Chrome for Developers](https://developer.chrome.com/docs/web-platform/notification-triggers)

Retrieved 2026-11-27.

- No web API schedules a notification ahead of time.

  > The development of Notification Triggers API, part of Google's capabilities project, has ended.
  >
  > | 5. Launch | Not started |

### [AlarmKit - Apple Developer Documentation](https://developer.apple.com/documentation/alarmkit)

Retrieved 2026-11-27.

- iOS apps schedule alarms with AlarmKit.

  > Schedule prominent alarms and countdowns to help people manage their time.

### [Wake up to the AlarmKit API - WWDC25 - Apple Developer](https://developer.apple.com/videos/play/wwdc2025/230/)

Retrieved 2026-11-27.

- An AlarmKit alarm rings when the phone is silenced or in a Focus.

  > When it fires, the alert breaks through the silent mode and the current focus.

- An AlarmKit alarm button can open the app.

  > Let’s set up an action using an app intent to open my app when the button is tapped.

### [Schedule alarms - Android Developers](https://developer.android.com/develop/background-work/services/alarms)

Retrieved 2026-11-27.

- An Android exact alarm fires when the app is not running and the phone is asleep.

  > They operate outside of your application, so you can use them to trigger events or actions even when your app is not running, and even if the device itself is asleep.
  >
  > The system invokes an _exact alarm_ at a precise moment in the future.

- An app that targets Android 13 or higher does not get the exact alarm permission at install.

  > The `SCHEDULE_EXACT_ALARM` permission is not pre-granted to fresh installs of apps targeting Android 13 (API level 33) and higher.

- The user must grant the exact alarm permission, and the user or the system can revoke it.

  > Unlike `USE_EXACT_ALARM`, the `SCHEDULE_EXACT_ALARM` permission must be granted by the user.
  >
  > Both the user and the system can revoke the `SCHEDULE_EXACT_ALARM` permission.

- The app checks the permission and opens the system settings screen to request it.

  > To check whether the permission is granted to your app, call `canScheduleExactAlarms()` before trying to set an exact alarm.
  >
  > Invoke an intent that includes the `ACTION_REQUEST_SCHEDULE_EXACT_ALARM` intent action.
