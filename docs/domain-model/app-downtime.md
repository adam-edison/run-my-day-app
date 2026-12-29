# App downtime

The app is down while no device runs your day, such as when the phone's battery dies or the app is closed. A device that is offline still runs your day, so a lost network connection is not downtime.

While a run is going, the device saves the current time every 30 seconds. When the app runs again, the time since the last save is downtime. Nothing is announced or recorded during downtime.

- Downtime does not count toward the current step's elapsed time. The step resumes with the elapsed time it had, the same as after a pause.
- A background step keeps running through downtime. It ends at its own time, and its task is ready to return when the app runs again.
- Time on the sign-in page after the session ends is downtime. After you sign in, the step resumes with the elapsed time it had when the session ended.
- A block that should have started during downtime starts when the app runs again, with its end unchanged.
- A block with an event that ended during downtime ends at its event end. The step that was running gets the Interrupted status with the elapsed time it had when the app stopped.
- A block started by hand, with a length and no event, ends at its end when that end passed during downtime. The step that was running gets the Interrupted status with the elapsed time it had, and unreached tasks stay due.
- A block whose whole event started and ended during downtime never starts and is not recorded. Its tasks stay due.
- Nothing that fell due during downtime is announced when the app runs again, such as a block-end warning, a block end, or a step sound. Only what starts now is announced.
- An appointment that is still going when the app runs again pauses the run. An appointment that ended during downtime is ignored, and the step resumes.
- A timed pause keeps running through downtime. It ends at the time it was set to end.
- Another open device does not count while the running device is down. It shows the run stopped at the elapsed time of the last save, and it can take over the run.

```text
"Morning" 07:00-08:00
07:10  Stretch running, 5 min elapsed; the battery dies
07:40  the app runs again -> Stretch resumes with 5 min elapsed

"Morning" 07:00-08:00
06:50  the app stops
07:20  the app runs again -> Morning starts, 40 min left

"Morning" 07:00-08:00
07:40  Shower running; the app stops
08:15  the app runs again -> Morning ended at 08:00;
       Shower is Interrupted with its elapsed time at 07:40
```

```text
"Housework" started by hand 09:00, 60 min, ends 10:00
09:40  Sweep running, 8 min elapsed; the app stops
10:30  the app runs again -> Housework ended at 10:00;
       Sweep is Interrupted with 8 min elapsed

"Stretch" 09:00-09:30 and "Work" 09:30-10:30
08:50  the app stops
11:00  the app runs again -> neither block starts, nothing is recorded

Dentist 09:30-09:45 (appointment)
09:10  Stretch running, 5 min elapsed; the app stops
10:00  the app runs again -> the appointment ended; Stretch resumes with 5 min

Laundry run, on demand
14:10  paused for 30 min, until 14:40; the app stops
14:30  the app runs again -> still paused, resumes at 14:40

Housework run, on demand: Wash is in the background until 09:50
09:20  Vacuum running, 15 min elapsed; the app stops
10:10  the app runs again -> Vacuum resumes with 15 min elapsed; Wash ended at 09:50,
       and Laundry returns when Vacuum ends

Shower run, on demand
08:02  Shower running, 2 min elapsed; the session ends
08:07  you sign in again -> Shower resumes with 2 min elapsed
```
