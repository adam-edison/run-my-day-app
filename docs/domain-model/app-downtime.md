# App downtime

A run counts by the clock while the app is closed. When the app runs again, the run is where it would be if the app had stayed open.

The app is down while no device runs your day, such as when the phone's battery dies or the app is closed. A device that is offline still runs your day, so a lost network connection is not downtime.

- The current step keeps counting. When its time runs out and it does not wait for done, it is done at that moment, and the next step starts at the same moment.
- A step with "wait for done" goes into overtime at the moment its time runs out. It stays current until you confirm it done.
- A view with a limit of minutes keeps counting too. When its time is up, it stops the current step at that moment, and the next step starts.
- A run whose last step ends during downtime is complete at that moment.
- A step that ended during downtime is recorded with the time at which it ended. A repeating task that it completes also counts from that time.
- A background step keeps running through downtime. When it ends, its task returns to the run at the same moment as with the app open.
- A paused run stays paused. A timed pause ends at the time it was set to end, and the run then goes on.
- Sleep that started during downtime pauses the run from the start of Sleep. A background step that ended during Sleep brings its task back at the moment when Sleep ended.
- A run that waits behind another run stays paused, also when the other run completes during downtime.
- Time on the sign-in page after the session ends counts too.
- A block that should have started during downtime starts when the app runs again, with its end unchanged.
- A run that goes on when a block's event starts during downtime pauses at the start of the event, as with the app open. The run stays paused until you resume it, even when the event is over.
- A block with an event that ended during downtime ends at its event end. The step that would be current at that moment gets the Interrupted status, with the elapsed time it would have then.
- A block started by hand, with a length and no event, ends at its end in the same way when that end passed during downtime. Unreached tasks stay due.
- A block whose whole event started and ended during downtime never starts and is not recorded. Its tasks stay due.
- Nothing that fell due during downtime is announced when the app runs again, such as a block-end warning, a block end, or a step sound. Only what starts now is announced.
- An appointment that started during downtime pauses the run from the start of the appointment. The run stays paused until you resume it, even when the appointment is over.
- Another open device does not count while the running device is down. It shows "Run here". When you press it, the run is where it would be if the running device had stayed on.

```text
Morning routine: Shower 10 min, Dishes 10 min, Pack gym bag 5 min, which waits for done
07:00  Shower starts
07:05  the app stops
07:40  the app runs again -> Shower was done at 07:10, and Dishes at 07:20;
       Pack gym bag is 15 min over time

Morning routine: Shower 10 min, Dress 10 min
07:00  Shower starts; the app stops
07:40  the app runs again -> Morning routine was complete at 07:20

Morning routine: Errands view (limit 10 min) with Clean car 30 min, then Shower 10 min
09:00  Clean car starts
09:04  the app stops
09:15  the app runs again -> the view stopped Clean car at 09:10 with 10 min elapsed;
       Shower runs since 09:10, with 5 min left
```

```text
"Morning" 07:00-08:00: Stretch 45 min
07:05  Stretch starts
07:10  the battery dies
07:40  the app runs again -> Stretch has 35 min elapsed, and 10 min left

"Morning" 07:00-08:00
06:50  the app stops
07:20  the app runs again -> Morning starts, 40 min left

"Morning" 07:00-08:00: Shower 30 min, Dress 30 min
07:20  Shower starts
07:40  the app stops
08:15  the app runs again -> Shower was done at 07:50, and Morning ended at 08:00;
       Dress is Interrupted with 10 min elapsed
```

```text
"Housework" started by hand 09:00, 60 min, ends 10:00: Sweep 30 min
09:32  Sweep starts
09:40  the app stops
10:30  the app runs again -> Housework ended at 10:00;
       Sweep is Interrupted with 28 min elapsed

"Stretch" 09:00-09:30 and "Work" 09:30-10:30
08:50  the app stops
11:00  the app runs again -> neither block starts, nothing is recorded

"Morning" 07:00-08:00
Laundry run, on demand: Fold 15 min
06:55  Fold starts
06:56  the app stops
07:45  the app runs again -> Fold is paused since 07:00 with 5 min elapsed;
       Morning starts, 15 min left

Dentist 09:30-09:45 (appointment)
09:05  Stretch starts, 45 min
09:10  the app stops
10:00  the app runs again -> Stretch is paused since 09:30 with 25 min elapsed

"Sleep" 23:00-07:00
Reading run, on demand: Read 40 min
22:45  Read starts
22:50  the app stops
07:30  the app runs again -> Read is paused since 23:00 with 15 min elapsed

"Sleep" 23:00-07:00
Laundry run, on demand: Wash 3 h in the background, Load dryer 45 min
22:45  Wash starts
22:50  the app stops
07:30  the app runs again -> Wash ended at 01:45; Load dryer runs since 07:00, with 15 min left

Laundry run, on demand
14:10  paused for 30 min, until 14:40; the app stops
14:30  the app runs again -> still paused, resumes at 14:40

Laundry run, on demand: Fold 20 min
14:00  Fold starts
14:10  paused for 30 min, until 14:40; the app stops
14:45  the app runs again -> Fold resumed at 14:40, and has 5 min left

Housework run, on demand: Laundry (Load washer 5 min, Wash 45 min in the background,
Load dryer 5 min), Vacuum 60 min
09:00  Load washer starts
09:05  Wash goes to the background, Vacuum starts
09:20  the app stops
10:07  the app runs again -> Wash ended at 09:50, and Vacuum at 10:05;
       Load dryer runs since 10:05, with 3 min left

Shower run, on demand: Shower 10 min
08:00  Shower starts
08:02  the session ends
08:07  you sign in again -> Shower has 7 min elapsed, and 3 min left
```

```text
Water plants, a daily task, 10 min
Monday 23:40   you start Water plants, and the app stops
Tuesday 08:00  the app runs again -> Water plants was done on Monday at 23:50,
               and it is due again on Tuesday
```
