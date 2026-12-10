# Non-Functional Requirements

These constraints shape the architecture. Each one gets worked through when the architectural principles are planned.

## Performance

- **Announcement timing.** The first sound of each step plays within 100 milliseconds of the moment the step is due to start. Timing is metronomic: every step start in a run keeps the same accuracy, with no drift that builds up over a run. Example: a posture held for 4 seconds, looped, starts each loop on the 4-second mark. The first sound may be a cue sound or an announcement, depending on the step's settings. An earlier app, Timer Machine, sometimes played an announcement late, so steps that should each last 4 seconds came out uneven.

- **Calendar change latency.** Run My Day reacts to a calendar change within 1 minute of the edit. Example: at 10:05 you move the Workout event's end from 10:00 to 10:30, and the Workout block runs again by 10:06. When a push notification from Google is lost, Run My Day still reacts to the change within 5 minutes of the edit.

- **Push latency.** A notice from the server must reach an open client within 2 seconds. Example: at 10:20 the laptop takes over "Morning," and the phone must stop running it by 10:20:02.

- **Activity log volume.** The activity log records every event, including every edit to a definition, for every user every day. Its growth must not slow down Run My Day. Reads such as streaks, conditions, and reports read the activity log and the metric entries, so storage and queries need a design that keeps them fast as the activity log grows. DR-0052 covers this design.

## Offline

- **Offline use.** Run My Day works fully offline on every platform. Changes made offline sync when the connection returns. Example: on a hike with no signal, you complete a task on the phone, and the web app shows it complete once the phone reconnects.

## Data safety

- **Backup frequency.** In local hosting and self-hosting, a backup of the database is written every hour. In the hosted version, a backup is written every day. Example: on a self-hosted Mac mini, a backup is written at 17:00. The disk fails at 17:40. The edits from those 40 minutes that no device still has are lost.

- **Backup retention.** Local hosting and self-hosting keep the newest 24 hourly backups, 7 daily backups, and 4 weekly backups. Older backups are deleted.

- **Backup location.** In the hosted version, each backup is kept off the server machine.

## Compatibility

- **Older app versions.** The server is updated before the apps. Each server release keeps accepting sync from older app versions. Example: some phones run an old app version for weeks, so the server keeps old columns until those versions are gone.

- **Breaking database changes.** A breaking database change is split across two releases. The first release adds the new column and keeps the old one. A later release removes the old column.

- **Breaking changes for self-hosters.** Breaking changes come only in major versions.

- **Local data across app updates.** An app update keeps the device's local data and its outbox.

## Privacy

- **Logs and error reports.** Logs and error reports have no task titles, step text, or calendar event titles. They identify items by ID, such as the task ID. They also have no passwords, session tokens, cookies, authorization headers, or Google tokens.

## Operator alerts

- **Alert conditions.** The operator gets an email alert when any of these happens:
  - A new server error reaches Sentry.
  - A calendar watch renewal fails, or a watch expires without renewal.
  - The 5-minute backup calendar check misses its schedule or fails.
  - In local hosting and self-hosting, no new database backup has been recorded for 2 hours.
  - A database backup fails its check.
  - A device is blocked because the server cannot apply an outbox entry. The alert comes on the first such entry. Network failures and server errors that are retried raise no alert.

  Example: at 14:00 a backup is written. At 16:00 the disk is full, and no backup has been recorded since 14:00. The server reports an error.
