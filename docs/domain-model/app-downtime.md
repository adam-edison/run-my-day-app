# App downtime

The app is down while no device runs your day, such as when the phone's battery dies or the app is closed. A device that is offline still runs your day, so a lost network connection is not downtime.

While a run is going, the device saves the current time every 30 seconds. When the app runs again, the time since the last save is downtime. Nothing is announced or recorded during downtime.

- Downtime does not count toward the current step's elapsed time. The step resumes with the elapsed time it had, the same as after a pause.
- A block that should have started during downtime starts when the app runs again, with its end unchanged.
- A block with an event that ended during downtime ends at its event end. The step that was running gets the Interrupted status with the elapsed time it had when the app stopped.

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

