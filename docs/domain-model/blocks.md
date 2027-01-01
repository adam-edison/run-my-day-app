# Block

A calendar event starts the block with the same title as the event. The match ignores case and leading or trailing spaces.

```text
block "Morning"
"Morning", "morning", " MORNING "  -> start the block
"Mornings"                         -> no match
```

Each block name is used once, because the name connects an event to its block. Capital letters and leading or trailing spaces make no difference. A name must contain text. An archived block does not count, and restoring it is refused while another block has its name.

```text
You have the block "Morning".

add the block " MORNING "        -> refused: You already have a block named Morning
rename "Evening" to "morning"    -> refused, it stays "Evening"
archive "Morning", add "Morning" -> saved
restore the archived "Morning"   -> refused: You already have a block named Morning
```

An all-day event never starts a block. A block event of any length starts its block, such as a 10-minute "Stretch" event.

An event on a blocks calendar that matches no block still reserves its time: nothing runs, and the time is not free time. When the event begins, Run My Day warns you once that there is no block for it. The warning goes away when you close it, and at the latest when the event ends.

```text
10:00-11:00 "Strech"  (no block has that title)
10:00  "There is no block for the 'Strech' calendar event." -> nothing runs until 11:00
```

Run My Day has a built-in block called "Sleep". A "Sleep" event on a blocks calendar starts it. While the Sleep block runs, nothing runs and Run My Day is silent: no announcements, warnings, or notifications. A task in the background that would return during the Sleep block returns when the Sleep block ends.

```text
"Sleep" 23:00-07:00
02:00  a background step of "Laundry" ends -> silent, nothing runs
07:00  Sleep ends -> Laundry returns
```

The Sleep block has no list and no settings, so the list of blocks does not show it. You cannot name a block of your own "Sleep", because your own block would never start.

```text
add the block "sleep"  -> refused: You already have a block named Sleep
```

A run that is going pauses when Sleep starts, and it waits until you resume it. A pause with a length then waits for you too. The music that you started yourself also pauses, and it stays paused until you press play. This is also true when a routine had already stopped it. The music of a routine pauses with the routine, and it goes on when you resume the routine.

```text
"Sleep" 23:00-07:00
22:50  you pause the Evening routine for 30 min
23:20  the Evening routine is still paused
07:05  you resume -> the Evening routine continues
```

You can start or resume something yourself during Sleep, and you hear it as usual. Sleep does not pause it again. When it is done, Run My Day is silent again until Sleep ends.

Calendar events can overlap with Sleep. Run My Day stays silent then too. A block with an event that starts during Sleep starts when Sleep ends, and it ends at its usual time. When its event is over before Sleep ends, the block does not start, and its tasks stay due. A block that runs when Sleep starts pauses, and it ends when its event ends. You do not hear that it ends. You also do not hear the end of a block whose event ends at the moment when Sleep starts. The warning about an event without a block also waits until Sleep ends.

```text
"Sleep" 23:00-07:00, "Morning" 06:30-07:30, "Strech" 06:45-07:15 (no block has that title)
06:30  silent, nothing runs
07:00  Sleep ends -> Morning starts, 30 min left;
       "There is no block for the 'Strech' calendar event."
07:30  Morning ends
```

Run My Day warns you about each event that overlaps with Sleep. You see the warning 30 minutes before Sleep starts, and you do not hear it. When you add the event later than that, or open the app later, you see the warning at once. It goes away when you close it, and at the latest when Sleep starts.

```text
"Sleep" 23:00-07:00, "Morning" 06:30-07:30
22:30  "The 'Morning' calendar event overlaps with Sleep."
23:00  the warning goes away
```

A block has an ordered list of routines and of task views that you made. It never offers All tasks or a built-in view. A block never has a task directly in its list. A routine in the list can have task views of its own, as routines.md describes. A task view's filter matches only tasks.

```text
Housework block 09:00-10:00
  1. Weekday cleaning routine   Monday: Vacuum, 10 min
  2. Home view                  tasks tagged "Home", limit 30 min
09:00  Vacuum runs
09:10  Home view: Wipe mirror, Water plants, ... for 30 min
```

A block starts at its event's start time. No confirmation from you is needed for it to start. When a block starts and a routine in it does not fit, Run My Day notifies you that the block is overbooked and by how much, and the first step starts anyway. The notification goes away when you close it, and at the latest when the first step ends or the block ends. A newer notification shows over an older one. The overbooked check counts only the work that plays that day, against the block's length minus its buffer. Tasks not reached before the block ends stay due.

The tasks of a task view never make a block overbooked, with or without a limit, because the block takes only as many of them as fit. This also holds for a view inside a routine. The time that the tasks of a view take still counts, so a routine after the view can be the one that does not fit.

```text
Morning block 07:00-07:30 (30 min): Morning routine, 45 min of steps
07:00  "Morning block is overbooked by 15 minutes" -> the first step starts
07:30  block ends -> the unreached steps stay due
```

```text
Work block 09:00-10:00 (60 min): Work view, 200 tasks of 15 min
09:00  the first task starts, and no message says that the block is overbooked
10:00  block ends after 4 tasks -> the other 196 tasks stay due
```

The time of a block counts from the start of its event, also when the app needs a few seconds to start it. When the app starts a block a minute or more after its event started, the first step gets its whole time from that moment.

```text
Morning block 07:00-07:30: Shower 20 min, Dress 10 min
07:00:02  the app starts Morning -> Shower has 19 min 58 s left
07:30:00  Dress is done, and Morning ends
```

A block ends when its time is up or when its list has nothing left to run in the foreground, whichever comes first. A task with a running background step does not keep a block open.

```text
Morning block 07:00-07:30
07:18  the list has nothing left -> "Morning ended" -> free time starts
```

A block that ended early starts again when its list gets new work before its event ends. A block can therefore run more than once in one event. Only work that was not there when the block ended counts as new. A task that you skipped does not start the block again, and neither does a late repeating task that you completed and that is still overdue.

```text
Morning block event 07:00-07:30, Tidy view's filter matches tasks tagged "Home"
07:18  nothing left -> "Morning ended" -> free time
07:22  you capture "Wipe mirror" tagged Home -> "Morning" -> Wipe mirror runs
```

```text
Morning block event 07:00-08:00, its list: Morning routine
07:15  you skip "Vitamins" in the routine; it stays due
07:18  the list is finished -> "Morning ended"; Vitamins does not start Morning again
```

You cannot stop a block that a calendar event started. You can pause it, or change its event in the calendar, and the block follows the event.

A block runs its list in order. The list can have the same task view in more than one position. Each run of a view continues from the point where the view's previous run ended. A block can repeat its list until the block ends. A block that repeats its list ends when a full pass over its list runs nothing. A routine in a repeating list plays on every pass, with the entries that play at that moment. Example: the Housework block, 09:00 to 11:00, repeats its list with the Tidy view. At 09:40 a pass runs nothing, so "Housework ended" plays and free time starts.

A task view in a block plays the same tasks as a task view in a routine, by the table in routines.md. You get a task with a due date on that date, and on every later day until you complete it. A due time later in the day does not hold the task back. You get a task without a due date on every day until you complete it. An overdue task gets no special place: the sort of the view decides the order, and the limit of the view still counts. You get an overdue repeating task once in each block, also when its next due date has passed too.

```text
Work block, every day, with the Work view: Pay rent, one-time, due Friday; Answer email, no due date

Wednesday  -> Answer email
Friday     -> Pay rent, Answer email
Saturday   -> Pay rent, when you did not complete it on Friday; Answer email

Water plants, daily with "Keep them all", due Monday. You did not do it until Thursday.
Thursday   -> Water plants once; you complete it -> due Tuesday, still overdue
Friday     -> Water plants once
```

A task view can have a limit: a number of tasks or a number of minutes. The limit belongs to the view, as tasks.md describes. Each run of the view in a block or a routine ends when its limit is reached. A minutes limit works like the end of a block. Each step starts while the view has time left, also when the step needs more time than that. The run screen then shows the line above the countdown, as Look-ahead and buffer describes. It has the name of the view, the time that the view has left, and the time that the step needs. You can open the page of the step from the run screen. When the time of the view is up, the running step is interrupted, and it keeps its elapsed time. The view's next run continues it. A task that a limit stops partway resumes at its next step with the Ready or Interrupted status in the view's next run. A task that a limit stopped partway, and that you finish somewhere else before the view's next run, is passed over in that run. A task that a limit stopped in the view's last position in the block stays partly done and due.

Overtime and an extension do not give the view more time. A pause does not use the view's time. The time goes on while the app is closed, as app-downtime.md describes. A step in the background keeps running when the view ends.

```text
Work block 09:00-10:00: 1. Errands view (limit 10 min)  2. Email view
09:00  Pack gym bag starts, 5 min, wait for done
09:05  overtime
09:10  Errands' 10 min are up -> Pack gym bag is interrupted with 10 min elapsed -> Email view's run starts
```

A task that you skip counts toward a limit of tasks. The time that you spent on a step before you skipped it counts toward a limit of minutes, and the rest of its estimate does not.

```text
Errands view, limit 10 min: Step A 4 min, Step B 3 min, Step C 5 min

you skip Step A after 1 min   -> Step B and Step C play to their end, because 9 min are left
you skip Step A after 3 min   -> Step B plays, and Step C stops after 4 min
```

A partly done task that a view continues counts toward that view's tasks limit, the same as a new task.

```text
Email view, limit 2 tasks: Invoice Joe (4 steps), Call bank, Book flight
Mon  Invoice Joe steps 1-2 done, then the block ends
Tue  Email view: Invoice Joe (steps 3-4), Call bank   -> 2 tasks, limit reached
```

A task that starts to match the filter during the view's run joins that run, in the place that the view's sort gives it. It does not interrupt the current step. The filter and the sort stay as they were when the block started.

```text
Morning block 07:00-08:00, Tidy view's filter matches tasks tagged "Home"
07:05  Tidy view: Water plants runs
07:10  you capture "Wipe mirror", tagged Home -> Water plants continues
07:12  Water plants done                      -> Wipe mirror runs in this run of Tidy view
```

The run of a view without a limit ends when the view's filter matches no more tasks that can run. A position is passed over when its view's filter matches no task that can run.

Two views:

```text
Email view: limit 1 task       Paperwork view: limit 1 task
Admin block: Email, Paperwork, Email, Paperwork, Email, Paperwork

run:  E1  P1  E2  P2  E3  P3
```

Three views, with both kinds of limit:

```text
Deep work view: limit 60 min   Email view: limit 1 task   Errands view: limit 10 min
Deep work view: D1 (5 steps of 20 min), D2 (3 steps of 20 min)
Work block: Deep work, Email, Errands, Deep work, Email, Errands

run:  D1(steps 1-3)  E1  R1 R2 (10 min)  D1(steps 4-5) D2(step 1)  E2  R3 ...
```

A minutes limit can stop a step:

```text
Errands view: limit 10 min

0 min   step A (4 min)
4 min   step B (3 min)
7 min   step C (5 min) starts; the line says "Errands ends in 3 min, this needs 5 min"
10 min  the limit is reached -> C is interrupted, and has 2 min left in the view's next run
```

A step that is longer than the whole limit needs more than one run:

```text
Errands view: limit 5 min, with Buy milk 10 min and Call bank 1 min
Morning routine: Errands view, Shower

day 1:  Buy milk (5 min), Shower
day 2:  Buy milk (the last 5 min), Shower
day 3:  Call bank, Shower
```

When the filters of several views in a block match the same task, the task runs in whichever view run reaches it first. A completed task does not run again in any view in that block run. A skipped task stays out of every view and every routine of the block for the rest of the block's calendar event, because a skip means "not now". This rule applies across restarts of the block within the same event. A skip belongs only to that run: when you pause the block and start something else, the other run can still play the task.

```text
Work block event 09:00-10:00, repeating: Email view (limit 1), Urgent view (limit 1)
09:10  Email -> Reply to boss -> you skip it
       Urgent -> Fix outage
09:40  nothing left -> "Work ended"
09:45  a new task -> Work starts again; Reply to boss stays out until 10:00
```

Two views that sort the same task:

```text
Work block, repeating: Email view (limit 1 task), Urgent view (limit 1 task)
Email sorts:  Newsletter, Invoice, Reply to boss
Urgent sorts: Reply to boss, Fix outage

round 1:  Email -> Newsletter    Urgent -> Reply to boss
round 2:  Email -> Invoice       Urgent -> Fix outage
```

A view that runs out:

```text
Paperwork view has only P1
Admin block: Email, Paperwork, Email, Paperwork, Email

run:  E1  P1  E2  E3   (Paperwork is passed over the second time)
```

## One run at a time

Only one run goes at a time. A run is a block from the calendar, a block you start by hand, or an on-demand run of a routine, task, session, or step. Whatever starts pauses everything else: a calendar block, an appointment, a run you start yourself, or a paused run that you resume. The pause is the same as your own pause, as steps.md describes. The current step stays current and keeps its elapsed time. A background step and a timer are not runs, so they pause nothing.

```text
07:00  Morning routine runs; Shower current, estimate 10 min
07:04  you start the step "Buy stamps" by hand
       -> Morning routine pauses; Shower keeps 4 min elapsed
       -> Buy stamps runs, and shows that Morning routine is paused
07:06  you resume Morning routine
       -> Shower continues with 6 min left; Buy stamps pauses
```

Two calendar blocks can overlap. The later one starts on time and pauses the earlier one. Only Sleep is different: a block with an event that starts during Sleep starts when Sleep ends.

```text
"Morning" 07:00-08:00, "Workout" 07:30-08:30
07:30  Workout starts -> Morning pauses between steps
08:00  Morning's event ends during the pause -> Morning ends; its unreached tasks stay due
08:30  Workout ends -> free time
```

A paused run waits until you resume it. When the run that is going completes or stops, the most recently paused run takes its place, still paused, and a notification says that it is waiting for you. A pause with a length waits for you too once something else starts.

```text
09:00  Housework block runs
09:20  you start the Stretch routine yourself -> Housework pauses
09:25  you start the step "Buy stamps" by hand -> Stretch pauses
09:40  Buy stamps done -> Stretch is waiting, paused most recently
09:41  you resume Stretch
09:50  Stretch complete -> Housework is waiting
09:52  you resume Housework
```

After an appointment, the paused run waits for you, with the return reminder that steps.md describes. You can resume it, or pause it again for more minutes.

```text
Housework block 09:00-11:00, Dentist 09:30-09:45
09:30  Dentist starts -> Housework pauses
09:45  Dentist ends -> Housework stays paused
09:55  return reminder sound
09:58  you resume -> Housework continues
```

## Look-ahead and buffer

Each block has a buffer, in minutes. The buffer is 0 until you set it.

Every step starts, also when it needs more time than is left. The run screen then shows a line above the countdown. The line says when the block ends, or when the next block starts, and how much time the step needs. You keep every button: you can finish the step early, skip it, pause it, or give it more time.

The line shows while the step's time left goes past the next known stop. The next known stop is the earliest of these: the running block's end minus its buffer, the start of the next calendar block, and the start of an appointment. A run that you start yourself has no block end, so only the other two apply. The line goes away when the step fits again, such as after you make the event longer. A step in overtime shows no line.

```text
Morning block 07:00-07:30, buffer 0
07:17  the next step "Stretch" needs 15 min -> Stretch starts
       the line says "Morning ends in 13 min, this needs 15 min"
07:25  you press Done -> the next step starts

Morning block 07:00-07:30, buffer 5 min
07:17  the next step "Stretch" needs 10 min, and 07:27 is after 07:25 -> Stretch starts
       the line says "Morning ends in 13 min, with a buffer of 5 min, this needs 10 min"

Write report, step "Draft", 30 min, 12 min elapsed
Work block 09:00-09:30, buffer 0, Draft is next at 09:10
09:10  Draft needs 18 min, and 09:28 is before 09:30 -> Draft resumes without a line
```

The buffer stops no step. A step that runs when the buffer starts keeps going until the block ends, and the next step starts in the buffer too.

```text
Morning block 07:00-07:30, buffer 5 min
07:15  Pack gym bag starts, 5 min, wait for done
07:20  overtime
07:28  you confirm done -> Vitamins starts
07:30  Morning ends
```

The plan view and the overbooked check use the block's length minus its buffer. For one block, every page shows the same number of minutes that it is overbooked by. That number assumes that you do the work that fits in the blocks before it.

A step that runs when the block ends is interrupted, and it keeps its elapsed time. The next run of the step continues from there. The same happens when another block or an appointment starts: the run pauses, and the step keeps its elapsed time.

```text
Errands block 10:00-10:20, first step "Grocery run", 40 min
10:00  Grocery run starts
10:20  Errands ends -> Grocery run is interrupted with 20 min elapsed

Morning block 07:00-08:00, "Stretch" 10 min starts at 07:20
07:22  you add the appointment "Call with Sam" 07:25-07:35
07:25  Call with Sam starts -> Morning pauses; Stretch keeps 5 min elapsed
```

## Runs you start yourself

An on-demand run of a routine, task, session, or step has no end time. It runs until its list is done or you stop it. Only the next calendar block or an appointment stops it early. Pausing it never costs it time.

```text
14:00  you run the "Laundry" routine on demand, estimate 40 min
14:10  you pause for 30 min
14:40  you resume -> Laundry continues; it has no end time
15:10  Laundry complete
```

A calendar block that starts during your own run starts on time. Your run pauses, and the current step keeps its elapsed time. The paused run waits for you when the block ends.

```text
"Morning" block event 07:00-07:30
06:50  you start the Laundry task yourself: Gather clothes 5 min, Load washer 8 min
06:55  Gather clothes done; Load washer needs 8 min, and Morning starts in 5 min
       -> Load washer starts; the line says "Morning starts in 5 min, this needs 8 min"
07:00  Morning starts on time -> the Laundry run pauses; Load washer keeps 5 min elapsed
07:30  Morning ends -> the Laundry run is waiting for you
07:31  you resume -> Load washer continues with 3 min left
```

You can start a block by hand, with a length, without a calendar event. It keeps the length you choose: it ends at its start time plus that length. A block started by hand follows every block rule for its length: the overbooked announcement, the block-end warning, the block end, and unfinished tasks staying due.

```text
09:00  you start "Housework" for 60 minutes; its routine has 75 min of work
       -> "Housework is overbooked by 15 minutes."
09:55  block-end warning
10:00  Housework ends; unreached tasks stay due
```
