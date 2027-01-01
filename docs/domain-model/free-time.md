# Free time

Free time is time with no block running, no appointment, no unmatched block event, and no on-demand run. Run My Day announces each stretch of free time with its end and the next event, or as "for the rest of the day" when nothing else is on the calendar. No task starts in free time by schedule, not even a due or overdue task. The only work that runs in free time is a task in the background returning to run its next step, or something you start on demand.

You hear the free time announcement when the free time starts. When you change your calendar during free time, so that the free time ends at another time, you hear the new end at once. When its speech is not ready yet, you hear the default sound, as steps.md describes. The time of the Sleep block is not free time. Free time can start when Sleep ends. A block with nothing to run leaves its time free. When you open the app during free time, you hear nothing. A block with nothing to run can also start when you open the app. You then hear its name, and then the free time.

```text
07:18  "Free time until 08:00, then Work"
07:30  you add the event "Dentist" at 07:45  -> "Free time until 07:45, then Dentist"
```

```text
07:00-07:18  Morning block runs
07:18-08:00  free time   "Free time until 08:00, then Work"
08:00-09:00  Work block
09:00-09:30  Dentist, an appointment, not free time
09:30-       free time   "Free time for the rest of the day"
```
