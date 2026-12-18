# Block

A calendar event starts the block with the same title as the event. The match ignores case and leading or trailing spaces.

```text
block "Morning"
"Morning", "morning", " MORNING "  -> start the block
"Mornings"                         -> no match
```

An all-day event never starts a block. A block event of any length starts its block, such as a 10-minute "Stretch" event.

An event on a blocks calendar that matches no block still reserves its time: nothing runs, and the time is not free time. When the event begins, Run My Day warns you once that it matches no block.

```text
10:00-11:00 "Strech"  (no block has that title)
10:00  "Strech matches no block" -> nothing runs until 11:00
```

Run My Day has a built-in block called "Sleep". A "Sleep" event on the blocks calendar starts it. While the Sleep block runs, nothing runs and Run My Day is silent: no announcements, warnings, or notifications. A task in the background that would return during the Sleep block returns when the Sleep block ends.

```text
"Sleep" 23:00-07:00
02:00  a background step of "Laundry" ends -> silent, nothing runs
07:00  Sleep ends -> Laundry returns
```

Each time Run My Day reads the calendar, it checks the next 48 hours for calendar problems:

- a block event that overlaps another block event
- a block event that overlaps an appointment

Run My Day assumes you cannot move your appointments, so an appointment that overlaps another appointment is not a calendar problem.

Calendar problems are announced at the start of each block, for as long as they exist. A problem found by a read is first announced at the next block start. The problems found at one time are announced as one warning: the earliest problem, with a count of the others. This warning never stops, pauses, or delays anything.

A calendar problem that involves the running block pauses it. When a read during a run finds such a problem, the current step finishes, then the block pauses, and Run My Day warns you to fix the calendar. A running block that reaches an overlapping block event pauses the same way. The block resumes once a read finds the problem fixed.

An appointment always pauses a running block during the appointment. Nothing in the block runs during the appointment, and the appointment takes its time out of the block's room.

```text
Monday 18:00 calendar read
  Tue 07:00-08:00 "Morning", Tue 07:30-08:30 "Workout"
  Tue 09:00-10:00 "Housework", Tue 09:30-09:45 Dentist
Monday 19:00 "Evening" block starts
  -> "Morning and Workout overlap on Tuesday,
      and 1 more event has a calendar problem."
Tue 07:00 "Morning" block starts, not fixed
  -> the same warning again
Tue 07:30 Morning reaches Workout
  -> Morning pauses: "Morning overlaps Workout. Fix the calendar."
Tue 07:34 you shorten Morning to end at 07:30
  -> the next read finds it fixed; Workout starts
```

```text
"Morning" 07:00-08:00 running
07:20  you add the appointment "Call with Sam" 07:40-07:50
07:20  read finds Morning overlaps "Call with Sam"
07:25  "Stretch" ends -> Morning pauses
       "Morning overlaps Call with Sam. Fix the calendar."
07:28  you move "Call with Sam" to 08:00-08:10
       the next read finds it fixed -> Morning resumes
```

A block has an ordered list of routines and task views. A block never has a task directly in its list.

A block starts at its event's start time. No confirmation from you is needed for it to start. When a block starts with more work than time, Run My Day notifies you that it is overbooked and by how much, and the first step starts anyway. Tasks not reached before the block ends stay due.

```text
Morning block 07:00-07:30 (30 min), 45 min of steps
07:00  "Morning block is overbooked by 15 minutes" -> the first step starts
07:30  block ends -> the unreached steps stay due
```

A block ends when its time is up or when its list has nothing left to run in the foreground, whichever comes first. A task with a running background step does not keep a block open.

```text
Morning block 07:00-07:30
07:18  the list has nothing left -> "Morning ended" -> free time starts
```

A block that ended early starts again whenever its list has something to run before its event ends. A block can therefore run more than once in one event.

```text
Morning block event 07:00-07:30, Tidy view's filter matches tasks tagged "Home"
07:18  nothing left -> "Morning ended" -> free time
07:22  you capture "Wipe mirror" tagged Home -> "Morning" -> Wipe mirror runs
```

A block runs its list in order. The list can have the same task view in more than one position. Each run of a view continues from the point where the view's previous run ended. A block can repeat its list until the block ends. A block that repeats its list ends when a full pass over its list runs nothing. A routine in a repeating list plays on every pass, so a block with a routine in its list runs until its time is up. Example: the Housework block, 09:00 to 11:00, repeats its list with the Tidy view. At 09:40 a pass runs nothing, so "Housework ended" plays and free time starts.

A task view can have a limit: a number of tasks, a number of steps, or a number of minutes. Each run of the view in a block ends when its limit is reached. A minutes limit ends the run when a step ends, at whichever comes first: the time is up, or the next step's estimate does not fit in the minutes remaining. A minutes limit does not interrupt a step. The first step of each run always starts, so a step longer than the limit still runs. A task that a limit stops partway resumes at its next step with the Ready or Interrupted status in the view's next run. A task that a limit stopped partway, and that you finish somewhere else before the view's next run, is passed over in that run. A task that a limit stopped in the view's last position in the block stays partly done and due.

A step that runs past a minutes limit through overtime or an extension keeps running until the block ends. The run ends when that step ends.

```text
Work block 09:00-10:00: 1. Errands view (limit 10 min)  2. Email view
09:00  Pack gym bag starts, 5 min, wait for done
09:05  overtime
09:10  Errands' 10 min are up; the block has not ended -> Pack gym bag keeps running
09:14  you confirm done -> Errands' run ends -> Email view's run starts
```

A partly done task that a view continues counts toward that view's tasks limit, the same as a new task.

```text
Email view, limit 2 tasks: Invoice Joe (4 steps), Call bank, Book flight
Mon  Invoice Joe steps 1-2 done, then the block ends
Tue  Email view: Invoice Joe (steps 3-4), Call bank   -> 2 tasks, limit reached
```

The run of a view without a limit ends when the view's filter matches no more tasks that can run. A position is passed over when its view's filter matches no task that can run.

Two views:

```text
Email view: limit 1 task       Paperwork view: limit 1 task
Admin block: Email, Paperwork, Email, Paperwork, Email, Paperwork

run:  E1  P1  E2  P2  E3  P3
```

Three views, each with its own kind of limit:

```text
Deep work view: limit 3 steps   Email view: limit 1 task   Errands view: limit 10 min
Work block: Deep work, Email, Errands, Deep work, Email, Errands

run:  D1(steps 1-3)  E1  R1 R2 (10 min)  D1(steps 4-5) D2(step 1)  E2  R3 ...
```

A minutes limit can end a run early:

```text
Errands view: limit 10 min

0 min   step A (4 min)
4 min   step B (3 min)
7 min   next step C is 5 min, only 3 min left -> switch now, C runs in the view's next run
```

When the filters of several views in a block match the same task, the task runs in whichever view run reaches it first. A completed task does not run again in any view in that block run. A skipped task stays out of every view for the rest of the block's calendar event, because a skip means "not now". This rule applies across restarts of the block within the same event.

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

## Blocks started by hand

You can start a block by hand, with a length, without a calendar event. An on-demand run of a routine, task, or session is also a block, with its estimate as its length. A block started by hand follows every block rule for its length: the overbooked announcement, the block-end warning, the block end, and unfinished tasks staying due.

Only one run goes at a time, whether it is a block from the calendar or a block, routine, task, session, or step started by hand. Starting a run by hand while another run goes pauses that whole run, with the same kind of pause as your own. Its current step keeps its elapsed time, and the time it stays paused counts as a pause. Both runs are listed, and only one of them runs.

```text
07:00  Morning routine runs; Shower current, estimate 10 min
07:04  you start the step "Buy stamps" by hand
       -> Morning routine is paused; Shower keeps 4 min elapsed
       -> Buy stamps is current; both runs are listed
```

A block started by hand may overlap an event on either calendar. The calendar problem rules apply to it, the same as to a block event.

```text
09:00  you start "Housework" for 60 minutes; 75 min of work
       -> "Housework is overbooked by 15 minutes."
09:55  block-end warning
10:00  Housework ends; unreached tasks stay due

14:00  you run the "Laundry" routine on demand, estimate 40 min
       -> a block from 14:00 to 14:40
```

A routine cannot be edited while it runs. An edit is refused until the run ends.
