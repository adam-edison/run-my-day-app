# Domain Model

Each setting controls only its own behavior. No setting changes what another setting does.

## Overview

### How work reaches your day

```mermaid
flowchart LR
    Calendar["Blocks calendar<br/>(read-only)"] -->|title match| Block
    Appointments["Appointments calendar<br/>(read-only)"] -->|takes time out of| Block
    Block -->|has, in order| Routine
    Block -->|has, in order| TaskView["Task view"]
    Routine -->|entry, in order| Task
    Routine -->|entry, in order| Progression
    Routine -->|entry, in order| Routine
    TaskView -->|filter matches| Task
```

Any routine entry can loop a set number of times.

You can also run any routine, task, or session on demand, without the calendar.

### Inside a progression

```mermaid
flowchart LR
    Progression -->|one active at a time| Level["Level<br/>(a full plan)"]
    Level -->|contains| Session
    Level -->|schedules by| Rotation
    Session -->|ordered, at least one| Step
```

### Inside a project and a task

```mermaid
flowchart LR
    Project -->|ordered, one-time only| Task
    Task -->|ordered, at least one| Step
```

Any step can loop a set number of times.

### Task fields

```mermaid
flowchart LR
    Task -->|has one| Status
    Task -->|at most one| Category
    Task -->|any number| Tag
    Tag -->|nests, up to three levels| Tag
    Task -->|has one| Priority
    Task -->|has| Notes
    Task -->|dated log| Comment
```

### Metrics and habits

```mermaid
flowchart LR
    Step -->|records| Metric
    FreeEntry["Free entry"] -->|records| Metric
    Habit -->|measures| Metric
```

### What conditions drive

```mermaid
flowchart LR
    Condition["Condition<br/>(checks the activity log)"] -->|unlocks| Task
    Condition -->|moves level up / down| Progression
    Condition -->|moves level up / down| Habit
    Condition -->|completes| Goal
```

### Achievements

```mermaid
flowchart LR
    Goal -->|reached| Achievement
    Progression -->|first move up to a level| Achievement
    Habit -->|first move up to a level| Achievement
```

## Settled

### Calendar

Run My Day reads the calendar and never changes it. It reads events from 24 hours back to a set number of days ahead. How far ahead is a setting in your app settings: 30 days by default, at least 2 days, at most 90 days. A failed read keeps the events from the last good read.

Each connected calendar is a blocks calendar or an appointments calendar. An event on a blocks calendar starts a block. An event on an appointments calendar is an appointment, such as a dentist visit. Run My Day warns you before each appointment. An appointment always pauses a running block. The warning times are a setting in your app settings, a list of times before the appointment, 10 minutes and 5 minutes by default.

An appointment that overlaps a block takes its time out of the block, so the block has less room for work.

```text
Workout block   09:00 ------------------------------ 10:00   (60 min)
Dentist                     09:30 -------- 09:45
room for work:  45 min
```

A block's start and end times are the start and end times of its event as last read. A calendar change has no rules of its own: the block start and block end rules apply to the event as it now reads. A new end time moves the block's end. A deleted event ends its block. An event renamed to another block's title ends the first block and starts the other.

When an event is extended past the current time after its block ended, the block starts again. The run continues from the point where the block ended, and an interrupted step resumes with its elapsed time.

```text
Workout block 09:00-10:00
10:00  block ends during Squats, 3 of 5 min elapsed
10:05  you move the event's end to 10:30
       Workout block runs again, Squats resumes at 3 min elapsed
```

### Block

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

### Routine

A routine is an ordered list of entries that repeats. Each entry is a task, a progression, or another routine. A routine has no steps of its own. A routine inside a routine works as a section, such as a morning cleaning routine inside the morning routine. A routine can belong to many blocks and many routines. A routine can never contain itself, directly or through other routines. Any routine entry can loop a set number of times, such as 4 rounds of a circuit routine.

A routine takes no limit. Each run of a routine in a block's list runs the routine from its start to its end.

A routine run is complete when its last entry ends, and incomplete when the run stops before then, such as at a block end.

```text
Morning routine: Shower, Pack gym bag, Vitamins
07:30  block ends during Pack gym bag
       Shower done, Pack gym bag interrupted (3 of 5 min), Vitamins not reached
       Morning routine run: incomplete
```

A task not reached before a routine run stopped stays due. It plays at the routine's next run.

An entry plays only under these conditions:

| Entry | Plays when |
| --- | --- |
| Task with a due date, one-time or recurring | its due date is today or earlier |
| Task without a due date | every time, until you complete it |
| Progression | the active level's rotation has a session due |
| Routine | every time. Each of its own entries follows this table |

```text
Morning routine, runs daily
  Water plants   repeats Mon, Wed, Fri
  Pay rent       one-time, due Dec 1

Mon  Water plants plays; you complete it -> next due Wed
Tue  Water plants does not play
Wed  Water plants plays
Dec 1  Pay rent plays, and keeps playing until you complete it
```

A task entry that cannot run is passed over, with no announcement. A task cannot run when its status is Inbox, Backlog, or Canceled, is complete, has an unlock condition that is not met, or is a project task with an earlier task in the project that is not complete.

```text
Morning routine: Shower, Fix bike, Vitamins
Fix bike has the unlock condition "Buy tube" complete, which is not met
run: Shower, then Vitamins, with nothing said about Fix bike
```

Loops nest. Each loop of a routine entry runs every one of its entries in order, with their own loops, all the way down to the steps. Estimates multiply the same way.

```text
Workout routine
  Circuit routine            x 3 loops
    Push-up task
      Step "10 push-ups"     x 2 loops

run order:  round 1: push-ups, push-ups
            round 2: push-ups, push-ups
            round 3: push-ups, push-ups   -> step runs 6 times
estimate:   step estimate x 2 x 3
```

A routine has zero or more playlists as its background music. With two or more playlists, a mode sets how they play on each run:

- **Random:** one of the playlists, picked at random.
- **Rotation:** one picked at random among the playlists this routine has played the fewest times.
- **Mixed:** every track of every playlist, shuffled in a new order.

Random and Rotation play the picked playlist in its own order.

A step can set its own music: a playlist, or silence. The nearest setting wins: a step's own music, then the music of the nearest routine around it. When a step or an inner routine with its own music ends, the music that played before it resumes at the same track and position. The music stops when the outermost routine ends.

While an announcement plays, the background music ducks or pauses, by a setting on each routine, duck by default. Ducking fades the music down to a set level, 40% of its volume by default, and fades it back up when the announcement ends. Pausing fades the music out, and when the announcement ends, the music rewinds 2 seconds and fades back in.

```text
Workout routine, music "Rock", during-announcement setting: pause
1:20.0  "10 seconds left" starts -> Rock fades out, pauses at 1:20.0
1:22.5  the announcement ends    -> Rock resumes at 1:18.0 and fades in
```

Each routine has these music settings:

| Setting | Choices | Default |
| --- | --- | --- |
| Volume | a percentage | 60% |
| Start | from the beginning, or resume | from the beginning |
| Resume back-up | a length | 10 s |
| Music before announcements | a length | 0 s |
| Fade-in | off, or a length | off |
| At the playlist's end | repeat, or go silent | repeat |
| Shuffle | on or off | off |
| During your own pause | keep playing, or pause | pause |
| Stop task | none, or a task in the routine | none |

- **Start:** the music starts when the routine's opening announcement ends. With "music before announcements" set, the music starts that long before the opening announcement. With a fade-in, the music rises evenly from silence to its volume over the fade length, and the first step's announcement plays when the fade ends. With both set, the opening announcement plays at the later of the two ends.
- **Resume:** the stopped position is kept per playlist, so every routine that resumes a playlist continues from the same place. Every stop of a resuming routine saves the position: a block end, the routine's completion, its stop task, a pause, and a sound mode that turns music off. Resuming starts the back-up length before the saved position. A routine set to start from the beginning neither reads nor saves the position. Music never rewinds except by the resume back-up and the 2-second rewind after a pause during an announcement.
- **Playlist end:** with repeat, the playlist starts again at its volume, with no fade-in. With go silent on a resuming routine, a playlist that played to its end asks "Playlist finished. Start over, or change?", and the block waits. Start over plays it from the beginning. Change plays the playlist you pick from the beginning and saves it as the routine's music.
- **Shuffle:** a shuffled playlist plays in a random order, with a new order each time it repeats. With resume, it continues the same shuffled order from the saved track, and no track repeats until every track has played.
- **Stop task:** with a stop task set, the music plays until that task is done. Otherwise it plays until the outermost routine ends.

```text
Workout and Run both play "Rock", both set to resume, back-up 10 s
Mon  Workout stops Rock at track 4, 2:10 -> saved for Rock
Tue  Run starts -> Rock plays from track 4, 2:00
```

```text
Morning routine (playlists: "Calm")
  Workout routine (playlists: "Rock")
    Push-up task
      Step "10 push-ups"          -> Rock
      Step "Rest", music: silence -> silence
  Shower task
    Step "Shower"                 -> Calm, resumed where it stopped
```

```text
Workout routine, playlists "Rock" and "Electronic", mode Rotation
Mon  Rock played 0 times, Electronic 0 -> random pick: Rock
Tue  Rock 1, Electronic 0             -> Electronic
```

A routine can set a minimum time, a maximum time, or both, between two of its steps. The time between them is the sum of the estimates of the steps between them. Saving a routine that breaks a spacing rule is refused. A run does not check spacing.

```text
"Morning": spacing "Take thyroid pill" -> "Eat breakfast", at least 30 min
  Take thyroid pill
  Shower           15 min
  Get dressed      10 min
  Eat breakfast
-> 25 min between them: saving is refused
-> add "Stretch" 10 min before breakfast: 35 min, saved
```

### Task view

A task view is a saved filter and sort over tasks. It is the only way a task outside a routine reaches a block. A filter can include or exclude tasks that belong to a routine. A filter condition can match tasks with an ID in a list you choose, such as "Prep slides" and "Call bank". A filter is a group, as in a Notion view. A group matches all or any of its conditions. Each condition is a field condition or another group. A filter nests at most 3 group levels deep. A filter with no conditions matches every task. Example: a filter that matches any of (tag "writing", ID in ["Prep slides"]) shows every task tagged "writing" and also "Prep slides".

### Task

A task has an ordered list of steps, with at least one step. A new task gets one step with the same title as the task. A task's estimate is the sum of its steps' estimates.

A task can have a due date, with an optional due time. A due time is a clock time: "due Friday 02:00" means 02:00 on calendar Friday. A due date without a time lasts until your day ends: with the day starting at 4:00, "due Friday" ends at 4:00 on Saturday. A "day starts at" setting, 4:00 by default, sets which date counts as today for every day rule, such as due today and repeats. Every day rule uses the time zone stored in your settings.

```text
Day starts at 4:00. It is 1:00 on calendar Friday, and you are still up from Thursday.

"due Thu"         (no time)  -> still due today; your Thursday ends at 4:00
"due Fri"         (no time)  -> due tomorrow, your Friday
"due Fri 02:00"   (time)     -> due in 1 hour, by the clock
```

A "first day of the week" setting, Monday by default, sets where each week starts for every weekly rule, such as a weekly window or a week-over-week report.

A change to "day starts at" takes effect at once: today ends at the new time. Past days keep the boundaries they had.

```text
Tue 14:00  you change "day starts at" from 4:00 to 6:00
           -> today, Tuesday, ends at 06:00 Wednesday
           -> Monday still ended at 04:00 Tuesday
```

When the time zone in your settings changes, today keeps its date and ends at "day starts at" in the new time zone. A date is never skipped or repeated. A day with a daylight saving change is 23 or 25 hours long.

```text
Day starts at 4:00. Tuesday 22:00 Eastern, you land in Los Angeles.
Time zone changes to Pacific: it is now Tuesday 19:00 Pacific.
-> Tuesday ends at 04:00 Wednesday Pacific, 3 hours longer
```

A recurring task is one task with a due date that moves forward each time you complete it. A missed recurring task stays overdue until you complete it or move its due date yourself.

A recurring task's repeat builds on TickTick's repeat model. The [task settings guide](task-settings-guide.md) explains each setting with examples.

A repeat has either a repeat rule or repeat dates:

- **Repeat rule:** every N days, weeks, months, or years, repeating by due date or by completion date.
- **Repeat dates:** a list of dates, repeating by due date.

An occurrence is one date that a repeat falls on.

A repeat by due date sets the next due date from the old due date. A repeat by completion date sets it from when you finished.

A repeat by due date has an "if missed" setting. **Stay overdue**, the default, moves the due date to the next occurrence after today. **Owe all** moves it to the next occurrence after the old due date, so every missed date is owed. **Move on** never makes the task overdue: when the day ends without a completion, the due date moves to the next occurrence.

A repeat ends never, on a date, or after a number of repeats.

A task has one status. There are six fixed statuses, in this order: Inbox, Backlog, Ready, Started, Done, and Canceled. Statuses cannot be added, renamed, or removed. Task view filters can match one or more statuses.

The Inbox status marks a new task that has not been reviewed yet. A task created by quick capture, by an import, or by an AI tool gets the Inbox status. A task with the Inbox status cannot run. Inbox tasks are hidden from task views unless a filter includes the Inbox status.

A task created in the task editor gets the Ready status. You move a task to Backlog, or create it in Backlog, when you don't plan to do it soon.

A task in the inbox is reviewed with one of these actions:

- Accept moves the task to Ready.
- Decline moves the task to Canceled.
- Mark as duplicate moves the task to Canceled and links it to the existing task.
- Snooze hides the task from the inbox until a time you choose. The task keeps the Inbox status.

Example: during the Morning routine you add the task "Call the dentist" by quick capture. "Call the dentist" gets the Inbox status, and the routine keeps going. That evening you accept it, and it moves to Ready.

A task has one priority from a fixed set: no priority, low, medium, high, or urgent. A new task has no priority.

A task has at most one category and any number of tags. Categories have an order you set. Tags have an order you set. Tags can nest up to three levels deep. A filter on a parent tag also matches tasks tagged with any tag nested under it.

```text
Home
+-- Garden
|   +-- Watering      "Water plants" is tagged Home/Garden/Watering
+-- Kitchen

filter on "Home"   -> matches "Water plants"
filter on "Garden" -> matches "Water plants"
```

A task has notes: one Markdown text with the current facts. Notes can have links, embedded images, and collapsible sections. A task also has comments: a dated log of entries, each of which can have images. You can edit or delete a comment. The activity log records each comment edit and deletion with the old text.

A task's skip count is the number of times you skipped it since you last completed it. The skip count is a field on the task. Only skips you choose count. A block that ends before reaching a task does not raise its skip count: the task stays due. A task that block events keep ending before is unscheduled as Overbooked.

Skipping a task means "not now", for every task, one-time or recurring. A skip changes nothing on the task: its due date stays the same, and a task without one stays without one. The skip raises the task's skip count. To pass an occurrence of a recurring task, you move its due date yourself.

```text
"Fix sink" (one-time, no due date), in the morning routine

Mon  you skip it  -> skip count 1, still no due date
Tue  it plays again

"Water plants", repeats Mon, Wed, Fri, due Mon

Mon  you skip it  -> still due Mon, skip count 1
Tue  overdue; it plays again
```

Tasks have no subtasks.

### Project

A project is an ordered list of one-time tasks. A project never contains a recurring task. The depth is always project, then task, then step.

A project has an order setting: in order, the default, or any order. In order, a project's tasks run in their set order, and a task can run only when every earlier task in the project is complete. Run My Day reads this from the project's order, with no stored condition. In any order, every task in the project can run at any time.

```text
"Paint the bedroom": Buy paint, Move furniture, Tape edges
in order:  Move furniture waits until Buy paint is complete
any order: Move furniture can run first
```

A project can have unlock conditions, the same as a task, including the condition "another project complete". While a project is locked, none of its tasks can run.

```text
"Paint the bedroom" unlocks when "Fix the drywall" is complete
"Fix the drywall" has 2 of 3 tasks complete -> Paint the bedroom locked
the last drywall task is done -> Paint the bedroom unlocks
``` Every task in the project stays visible, including a task that cannot run yet. A project's estimate is the sum of its tasks' estimates.

A project can have a start date. Its tasks stay hidden until that date.

### Activity log

The activity log records each event with its time, the item it is about, and the old and new values of each field that changed. It records these events:

- Steps: each step run with its estimate at the time it ran, its real time, and whether it ended Done or Skipped, every step status change, each loop end with its real time, each extend with the time added, each pause and resume, each send to the background and return with its length, and each metric the step records.
- Tasks: every task status change, each add and delete, each skip, each missed step, each due date move, each field edit, and each unscheduling with its reason, such as Overbooked.
- Blocks and routines: each block start, end, and restart within one event, each interruption by an appointment or a block end, and each routine run start and its end as complete or incomplete.
- Progressions and habits: each session skip, and each level move up or down.
- Goals and achievements: each goal reached and each achievement earned.
- Definitions: each edit to a condition, a level, a habit, or a goal.
- Metric entries: each add, edit, and remove of a metric entry, with the old and new values.
- Undo: each undo, with the event it reverses.

Some values are fields on their item, updated by the item's own events:

| Item | Field | Updated when |
| --- | --- | --- |
| Task | skip count | goes up by 1 on a skip, goes down by 1 when a skip is undone, and resets to 0 on a completion |
| Task | completion count | goes up by 1 on a completion, and goes down by 1 when a completion is undone |
| Task | last completed at | each completion, and each undo of the latest completion |
| Step | latest 5 loop real times | each loop end, and each undo of a done |
| Step | learned estimate | each change to its latest 5 loop real times |
| Progression, habit | highest level reached | each level move, including a move that is undone when a daily result changes |

Every other value that a feature shows is computed when it is read, from the activity log, the metric entries, and the definition versions. Such values include a streak, the percentage of passing days, a progression's run count toward a level, and an average or a total over any window.

The History view shows a table with one row per step run, newest first. Each row shows the routine or task, the step, the start time, the estimate at the time, the real time, and Done or Skipped. A search box filters the rows by step title and by routine or task title. Filters narrow the rows by routine, task, step, status, and date range. A click on a column header sorts the table. A Group by run switch groups the rows under each run, with the run's total real time.

```text
Search "stretch", Group by run on
Morning routine, Mar 3, 07:00, total 24 min
  Stretch    est 10 min   real 12 min   Done
Morning routine, Mar 2, 07:05, total 20 min
  Stretch    est 10 min   real 0 min    Skipped
```

The Span view shows any span of time: a day, or a number of days, weeks, months, or years, with back and forward buttons. Weeks start on the first day of the week setting. A past span shows a summary: the steps done, the time spent per category and per tag, the habits met, the goals reached, the achievements earned, the level moves, and the misses. A future span shows the plan: each day's blocks, the estimated work against each block's length, and each block that is overbooked. The current span shows the summary up to now and the plan after now.

```text
Span: this week, Mon Mar 2 to Sun Mar 8, today is Wed Mar 4 at 12:00
Mon to Wed 12:00: 31 steps done, Health 4 h 10 min, Work 9 h, 2 misses, "Run 3 km" moved up to "Run 5 km"
Wed 12:00 to Sun: Thu Morning block, 60 min, 75 min of work, overbooked by 15 min
```

A device keeps the latest 90 days of the activity log and of metric entries. A value that needs older data is computed on the server and sent to the device. A device can cache a computed value together with the inputs it was computed from. A cached value is computed again only when one of its inputs changes.

A day's result follows from two inputs: the version of the definition that applied that day, and the metric entries inside that day's window. Editing a definition creates a new version from the moment of the edit, so days before the edit keep the earlier version. Adding, editing, or removing a metric entry changes the result of every day with a window that contains the entry.

Level moves and achievements follow from the daily results. A condition that a step's value can meet, such as "run 100 km total", is judged when that step ends. A condition that depends on a whole day, such as "70 oz every day for 12 days", is judged once the day is finished, at the start of the next day. When a daily result changes, Run My Day judges the later level moves and achievements again. A level move that no longer happens is undone, and an achievement that is no longer earned is removed.

Example: the water habit's level 2 has the condition "70 oz in any 1 day". The habit moves up to level 3 after 12 passing days in a row.

On Nov 11 you edit level 2 to 80 oz. On Nov 12 the daily results are:

| Days | You drink | Judged with | Result |
| --- | --- | --- | --- |
| Nov 1-10 | 72 oz a day | level 2 version 1: 70 oz | passed |
| Nov 11-12 | 82 oz a day | level 2 version 2: 80 oz | passed |

On Nov 12 the streak reaches 12 days. The habit moves up to level 3, and you earn the achievement "Reached L3".

On Nov 13 you remove a 16 oz entry from Nov 3:

| Day | Before | After |
| --- | --- | --- |
| Nov 3 total | 72 oz, passed | 56 oz, missed (judged with version 1: 70 oz) |
| Nov 1-2, Nov 4-12 | passed | passed (inputs unchanged) |
| Streak on Nov 12 | 12 days | 9 days |
| Level | 3 | 2 (the move up is undone) |
| "Reached L3" | earned | removed |

You can edit a past step's real time, and you can delete a past run. Deleting a run removes everything the run recorded: its step statuses, real times, and metric entries. The activity log records each edit and each deletion with the old values. Counts, learned estimates, reports, and daily results then use the changed data, the same as after an edit to a metric entry.

```text
Tue  "Stretch" recorded 25 min; it took 10 min
Wed  you edit it to 10 min -> its learned estimate uses 10 min

Tue  you started "Morning" by mistake; Stretch Interrupted, 2 min
Wed  you delete that run -> its records are removed
```

### Condition

A condition is a check against your completions, metric values, and dates. Unlock conditions, habits, goals, and progression levels all use the same condition concept.

### Unlock conditions

Any task, one-time or recurring, can have a list of unlock conditions. Each task has a setting for whether it unlocks when all of its conditions are met or when any one of them is met. A locked task stays hidden until it unlocks. A task shows its unlock conditions. A condition can be:

- another task completed a set number of times, including once
- another task is due
- another project complete
- a metric condition
- a time window

An "another task is due" condition is met while the other task is due. By default, "due" includes overdue. A setting on the condition can leave overdue out. A task that follows another task this way moves with it, so one missed day does not shift a separate schedule.

```text
"Fertilize plants" unlocks while "Water plants" is due
"Water plants" repeats every 3 days by completion date
Mon  Water plants due -> Fertilize plants unlocked
Mon  missed; Tue  Water plants overdue -> Fertilize plants still unlocked
Tue  you water -> Water plants due Fri; Fertilize plants locked until Fri
```

A time window is a stretch of time that is met while the current time is inside it. A time window either happens once or repeats every year, month, week, or day. A task with a time window condition is locked outside the window and unlocks when the window starts. A due date that falls while the task is locked is never missed. When the task unlocks, such a due date moves to the first occurrence inside the window. A task can have several time window conditions. With the "any one" setting, the task is unlocked inside any of its windows. The task shows its windows.

| Time window | Example task |
| --- | --- |
| every year, Oct 1 - Mar 31 | Wipe condensation off the windows |
| every month, day 1 - day 5 | Pay bills |
| every week, Sat - Sun | Mow lawn |
| every day, 06:00 - 10:00 | Take vitamins |
| once, Dec 1 - Dec 24 2026 | Buy gifts |

```text
"Walk the dog", unlocks when any one condition is met
time window: every week, Mon - Fri, 06:00 - 08:00
time window: every week, Sat - Sun, 08:00 - 10:00
Tue 07:00  -> unlocked
Sat 07:00  -> locked, hidden
Sat 08:00  -> unlocked
```

A task can have a start date. The task stays hidden until that date.

A condition is stored on the item that it changes.

Conditions can never be circular: no task's unlock conditions can lead back to itself.

Deleting anything that an unmet condition points at is refused, such as a level that an unreached goal points at, or a task that another task's unlock condition points at.

### Progression

A progression is an ordered list of levels. Each level is a whole training plan: a set of sessions and one rotation for them. For example, a push-up progression starts at 10 push-ups twice a week. It moves to four times a week, then to changing sets and reps, then to a two-week rotation of push-up types such as handstand push-ups one day and triangle push-ups another. Exactly one level is active at a time.

### Session

A session is a planned bout of practice inside a progression level, such as "Tree pose" or "Wide push-ups". A session has a title, steps, and an estimate, and its steps record metrics, the same as a task. A session is not a task: it has no repeat, no due date, no unlock conditions, and no place in a project or a task view. The level's rotation sets when a session is due. You can also run a session on demand.

A session belongs to exactly one level of one progression. When two levels or two progressions use the same exercise, each has its own session with its own events in the activity log. Progress across them is tracked through a shared metric, such as "Tree hold, seconds".

### Rotation

A level's schedule is a rotation: an ordered list of slots, where each slot has one of the level's sessions or is a rest day. For example, a 14-day rotation of standing postures with 2 rest days. Rotations exist only on progression levels.

A new progression has a start date that you choose. Before its start date, no session is due, and no day is judged.

You can pause a progression and resume it later. While a progression is paused, no session is due, and no day counts toward moving up or down. It resumes on the same slot.

```text
Push-ups, level 3, next slot B
Nov 3   you pause it (wrist injury)
Nov 3-16  no session due; these days are not judged
Nov 17  you resume it -> slot B is due
```

After its last slot, a rotation starts again at its first slot. A level move takes effect at the end of the current level's pass through its rotation. The new level's rotation then starts at its first slot.

```text
Level 2 rotation A, B, C; yesterday was B
overnight: move up to level 3, rotation X, Y, Z
today: C (level 2 finishes its pass)   next: X (level 3 starts)
```
 A missed slot stays due until you do it, and every later slot shifts by a day. A rest day passes when a day passes. A skip on a session means "not today": the rotation stays on the same slot, and every later slot shifts by a day.

### Levels in your day

- The active level's sessions are due on the days its rotation sets.
- Inactive levels' sessions are hidden everywhere except the progression editor and the level choice for one run. A move back down to a level makes that level's same sessions active again.

A progression runs as a routine entry or on demand. A routine runs from a block or on demand. An on-demand run of the due session counts as doing its slot, and the rotation moves to the next slot. An on-demand run of any other session leaves the rotation on the same slot. An on-demand run on a rest day leaves the rotation on the rest day, and the rest day passes when the day passes. A routine entry that is a progression plays the active level's session due that day and is passed over on a rest day. The routine itself does not change when the level changes.

Each level can have move-up conditions and move-down conditions, and the progression changes levels automatically when they pass. You can also set a progression's or habit's level by hand. A level set by hand takes effect at once: a progression's new rotation starts at its first slot that day. The activity log records the change.

Move-down conditions are optional. After any level move, up or down, by condition or by hand, the new level's move-up and move-down conditions count only days from the move on.

```text
Levels 3 and 2 each move down after no session in any 14 days
Oct 18  last session
Nov 1   L3 -> L2
Nov 2   L2 stays: only Nov 1-2 count
Nov 15  still no session -> L2 -> L1
```

The top level has no move-up conditions, because no level is above it. The bottom level has no move-down conditions, because no level is below it.

A level's number is its position in the progression's order. Goals and conditions point at a level itself, never at its number. Adding or reordering levels renumbers them, and each goal and condition still points at the same level. The active level stays active when levels are added around it. A move up goes to the next level in the current order. Every level stays editable, including reached levels.

```text
before                          after inserting "3x a week"
L1  2x a week                   L1  2x a week
L2  4x a week   <- active       L2  3x a week   (new)
L3  sets/reps   <- goal         L3  4x a week   <- still active
                                L4  sets/reps   <- goal still points here
```

A move up does not happen while the new level would not fit in the blocks that run it. The move happens once the blocks have room. This rule applies only to progressions. A habit move up happens as soon as its move-up conditions pass.

When a progression's session is about to start, you can choose a lower level for that one run, such as level 2 instead of level 5. Only levels below the active level can be chosen. Run My Day then lists the chosen level's sessions, and you pick the one to run, such as "Wall push-ups". The choice changes only that run. A lower-level run records its metrics like any other run. Move-up and move-down conditions are metric conditions, so each condition counts the run only if the run's metrics meet it. The active level stays the same, and the next run uses the active level again. The active level's rotation stays on the same slot, so the session that was due plays at the next run.

```text
Push-ups, active level L5
Tue 07:00  "Diamond push-ups" (L5) is due
           you choose L2, then "Wall push-ups"
Wed 07:00  "Diamond push-ups" (L5) runs
```

### Step

A step is a small unit of work inside a task or a session. Steps run in order. Every step has an estimate. A step can record a metric value. Metrics attach to steps, not tasks.

A step can have a list of unlock conditions, the same as a task, with the same setting for whether it unlocks when all of its conditions are met or when any one of them is met. A step with an unmet condition is passed over in the run, with no announcement. A task's or session's estimate for a run counts only the steps with met conditions when the run starts.

```text
"Morning meds"
  Take vitamin D    no condition
  Take iron         time window: every week, Mon, Wed, Fri
  Order more iron   metric: iron pills left below 30

Tue, 60 pills left -> runs "Take vitamin D", estimate 1 min
Mon, 29 pills left -> runs all three steps
```

#### Running steps

Exactly one step is current at a time. It stays current until you confirm it done, its time runs out without "wait for done", you skip it, you send its task to the background, a view limit ends at its boundary, or an interruption stops it.

Each step has a "wait for done" setting. With it off, the next step starts when the step's time runs out. With it on, the step counts into overtime until you confirm it is done. Confirming sets the step's real end time. The last step of a task follows its own setting too. When the last step has wait for done off, the task completes when that step's time runs out.

```text
Pack gym bag, estimate 5 min, wait for done

0 -------- 5 min -------- 7:15
           countdown 0    you confirm done -> overtime +2:15, real time 7:15
```

Run My Day announces nothing when a step's countdown reaches zero. When a step without "wait for done" reaches zero, it ends and the next step starts. The only sound then is the next step's start announcement, if that step has it on. When a step with "wait for done" reaches zero, it enters overtime with no sound. The only sound in overtime is the nag, if the step has nagging on.

Nagging is a repeated announcement that plays while a step needs your input. Nagging is a setting on the step, off by default. Turning it on requires an interval of at least 30 seconds, 30 seconds by default. A step needs your input in two cases:

- **Overtime** on a step with "wait for done": each nag plays the nag announcement.
- **An unanswered metric prompt:** each nag repeats the prompt's question.

Nagging stops when the step no longer needs your input: you confirm done, answer the prompt, extend, skip, or pause.

```text
Pack gym bag, estimate 5 min, wait for done, nagging every 30 s

07:00    step starts
07:05    countdown hits 0, overtime starts
07:05:30 nag
07:06    nag
07:06:20 you confirm done -> nagging stops
```

A step has three warnings, each its own setting on that step:

- **Halfway:** at the middle of the step's time.
- **Time-left warning:** a set time before the step's time runs out, any positive length.
- **Next up:** a set time before the step's time runs out, announcing the next step.

A new step starts with all three warnings off. A looped step's warnings play in every loop, each timed from that loop's start. In every loop but the last, next up announces the step's next loop.

```text
Step "Plank", 1 min, x 3 loops, halfway on, time-left warning 10 s
each loop: 0:30 "Halfway through Plank", 0:50 "10 seconds left"
```

```text
Write report, step "Draft", 30 min, next step "Review"

07:00  start
07:15  halfway     "Halfway through Draft"
07:25  time-left warning   "5 minutes left"
07:29  next up     "Next: Review"
07:30  end
```

Each announcement's setting is stored on the item it announces:

| Announcement | Setting is stored on |
| --- | --- |
| Block start | the block |
| Overbooked | the block |
| Block-end warning | the block, with a lead time of any positive length |
| Block end | the block |
| Resuming | the task |
| Step start | the step |
| Routine start | the routine |
| Routine complete | the routine |
| Free time | your app settings, because free time belongs to no block |

```text
07:00  "Morning block"               block start, set on the block
07:00  "Morning routine"             routine start, set on the routine
07:00  "Shower, 10 minutes"          step start, set on the step
07:15  "Morning routine complete"    routine complete, set on the routine
08:00  "Free time until 09:00"       set in app settings
```

Announcements never overlap. One that falls due while another plays starts when the other ends. Announcements due at the same moment play in this order: block end, block start, overbooked, routine complete, routine start, resuming, step start, block-end warning, time-left warning, halfway, next up, nag.

```text
Stretch, 10 min, halfway on, time-left warning 5 min; the block ends at 07:30

07:25  three fall due at once -> 1. block-end warning
                                 2. "5 minutes left"
                                 3. "Halfway through Stretch"
```

Every announcement's text is a template you can edit. A template is limited to 200 characters, so an announcement lasts under about 15 seconds of speech. Each announcement has its own variables:

| Announcement | Variables | Default template |
| --- | --- | --- |
| Block start | block name, end time | "{block name}" |
| Overbooked | block name, minutes over | "{block name} is overbooked by {minutes over}" |
| Block-end warning | block name, time left | "{block name} ends in {time left}" |
| Block end | block name | "{block name} ended" |
| Routine start | routine name, estimate | "{routine name}" |
| Routine complete | routine name | "{routine name} complete" |
| Resuming | task name | "Resuming {task name}" |
| Step start | step name, estimate, task name, loop number, loop total | "{step name}, {estimate}" |
| Halfway | step name | "Halfway through {step name}" |
| Time-left warning | step name, time left | "{time left} left" |
| Next up | next step name | "Next: {next step name}" |
| Nag | step name, overtime | "{step name} is over time" |
| Free time | end time, next event | "Free time until {end time}, then {next event}", or "Free time for the rest of the day" when nothing follows |

A loop number has no announcement of its own. To say it, you add a step with a step start template that uses the loop number and loop total variables, and you place that step wherever the number should be said. The variables refer to the nearest loop that contains the step.

A count at the start of each round:

```text
Circuit routine entry, x 3 loops
  Round    step, 2 s, template "Round {loop number} of {loop total}"
  Squats   step, 1 min
  Lunges   step, 1 min

07:00:00  "Round 1 of 3"
07:00:02  "Squats, 1 minute"
07:01:02  "Lunges, 1 minute"
07:02:02  "Round 2 of 3"
```

A count after each completed rep:

```text
Breathing routine entry, x 10 loops
  In       step, 4 s
  Hold     step, 4 s
  Out      step, 4 s
  Count    step, 1 s, template "{loop number}"

 0 s  "In"
 4 s  "Hold"
 8 s  "Out"
12 s  "1"
13 s  "In"
```

Each of a step's announcements plays an ordered list that you build on that step: any number of sounds, the announcement's speech, and vibrations, in any order. Each item starts when the one before it ends. The first item plays on the announcement's mark. A sound is a sound file. Run My Day ships a set of sounds to choose from. These lists are separate from background music.

```text
Step "Plank", step start announcement
0.0 s  sound "whistle"         <- first item, on the start mark
0.8 s  "Plank, 1 minute"
2.1 s  sound "ticking clock"
```

A new block starts with block start, overbooked, and block end on, and with the block-end warning on, 5 minutes before the end. The free time announcement is on by default. A new routine starts with routine start and routine complete on. A new task starts with resuming on. A new step starts with its step start announcement on.

When a task returns to the foreground partway through, its resuming announcement plays, then its next step's start announcement, each by its own setting. This happens when a view's next run continues the task, when a task in the background returns, and when an interrupted step resumes.

```text
Work block list: 1. Deep work view (limit 3 steps)  2. Email view (limit 1 task)  3. Deep work view
09:00  Deep work: Write report steps 1-3, then the limit is reached
09:30  Email: "Reply to Sam"
09:35  Deep work again: "Resuming Write report", then "Draft, 30 minutes"
```

A step with step start, all warnings, and nagging off is silent: no announcement plays for it.

```text
Workout routine
  Squats            step start on    "Squats, 5 minutes"
  Put weights down  step start off   (silent 30-second filler step)
  Lunges            step start on    "Lunges, 5 minutes"
```

Confirming done before a step's time runs out ends the step early, records its real time, and starts the next step.

```text
Dishes, estimate 10 min

0 ------ 6 min ------ 10 min
         you confirm done -> real time 6 min, next step starts now
```

#### Extend

Extend adds time to the current step's countdown for this run only. The step's estimate does not change. Its real time, including the extension, still feeds learned estimates. An extension can be any positive length, in seconds, minutes, or hours. Extending a step in overtime gives it that much time from now. When an extension runs out, the step follows its own nagging setting, with no extra announcement.

```text
Pack gym bag, estimate 5 min, wait for done

0 ------ 5 ------ 7 min      at +2:00 overtime you extend by 5 min
                  |--- 5 ---| countdown ends at 12 min
```

#### How a task ends

A step has one of six fixed statuses:

| Step status | Meaning |
| --- | --- |
| Ready | The step has not run in this pass of its task. |
| Current | The step runs in the foreground. |
| Background | The step is a background step, and its time is counting down. |
| Interrupted | The step stopped partway and resumes later with its elapsed time. |
| Done | The step ended when you confirmed it done or when its time ran out. |
| Skipped | The step ended when you skipped it or skipped its task. |

```text
Laundry, partway through
  Load washer   Done
  Wash          Background
  Load dryer    Ready
  Dry           Ready
  Fold          Ready
```

A step ends as Done or Skipped. An interrupted step is not ended: it resumes later. A task completes once every step is done or skipped and at least one step is done. A completed task gets the Done status. A task with every step skipped counts as skipped, not complete. Skipping a task skips all its remaining steps at once, and the task then ends by the same rule. A task completes only through its steps, so every completion keeps its step statistics. A skipped step records no real time and does not feed learned estimates.

You can start a step by hand, outside a run. It runs on demand, as a block with the step's estimate as its length. When you confirm it done, its real time is recorded, the same as in any run.

```text
14:00  you start the step "Buy stamps", estimate 20 min
14:35  you confirm done -> the step is Done with 35 min real time
```

"Start a timer" is a shortcut. You give a name and a length. Run My Day creates a one-time task with the Ready status and one background step of that length. You can start it at once, or first edit the task like any other, such as to add steps, sounds, or a metric, and then start it. It runs on demand, and whatever else is running stays in the foreground. When the background step ends, its announcements play, and the task completes like any other.

```text
14:00  you start a timer: "Laundry", 45 min
       -> task "Laundry", background step 45 min, started at once
14:00  "Write report" keeps running
14:45  "Laundry is done" -> Laundry is Done
```

When you forgot to start a step, you can mark it done by hand instead. Run My Day then asks for the time spent. The step's estimate is the suggested answer. You can accept it, enter another time, or leave it empty. An empty answer records the step as Done with no time spent. The task completes through its steps, by the same rule as in a run.

```text
15:00  you check off the step "Buy stamps", estimate 20 min
       "How long did it take?" suggested: 20 min
       you enter 35 min -> the step is Done with 35 min time spent
```

```text
Clean kitchen
  [x] Dishes     done
  [x] Counters   done
  [ ] Floor      <- you skip the task: Floor is skipped
                    2 done + 1 skipped -> task complete

Clean kitchen
  [-] Dishes     skipped
  [-] Counters   skipped
  [-] Floor      skipped  -> no step done -> task skipped
```

A task keeps its completed steps when a run stops partway, and its next run starts at its first step with the Ready or Interrupted status. A partly done task counts only its Ready and Interrupted steps toward a block's room. When a recurring task completes, it first gets the Done status. Then it gets the Ready status. Its due date moves to the next due date, and its steps are reset to the Ready status.

```text
Clean kitchen (estimate 25 min)
  [x] Dishes     10 min
  [x] Counters    5 min
  [ ] Floor      10 min   <- next run starts here; counts 10 min toward block room
```

#### Pause

You can pause at any time. While paused, all sound from Run My Day stops, except the end of a background step with "interrupt when done", which plays during the pause. Confirming done or skipping while paused ends the pause, and the next step starts at once. Paused time does not count toward a step's elapsed time or toward a view's minutes limit.

```text
Dishes, estimate 10 min

0 ---- 4 min [paused 6 min] ---- resume at 4 min elapsed, 6 min left
```

A pause can have a length, any positive length in seconds, minutes, or hours. A timed pause ends when its length runs out, and the run resumes.

An appointment pauses a running block with the same kind of pause. The pause lasts until you resume, even after the appointment ends.

```text
Dishes running, 4 min elapsed
09:30  Dentist starts  -> paused; all sound stops; elapsed stays 4 min
09:45  Dentist ends    -> still paused until you resume
```

Run My Day has a sound mode: normal, vibrate, or silent. The sound mode applies last and always wins over every other sound setting.

| Sound mode | What plays |
| --- | --- |
| Normal | everything, with music ducking or pausing during announcements |
| Vibrate | no sounds, speech, or music; one vibration and a silent notification for each announcement |
| Silent | nothing |

A change of sound mode takes effect at once. Switching to vibrate stops the music. Switching to normal announces the current step at once and restarts the music: from the beginning, or from its saved position for a routine set to resume.

When an appointment starts, the sound mode switches to vibrate, because spoken text can contain private information. Vibrate mode stays on until you resume, even when the appointment ends early. Resuming switches the sound mode back to normal.

When an appointment ends and you have not resumed, a return reminder notification repeats on an interval until you resume. The interval is a setting in your app settings, 10 minutes by default. How the notification alerts you follows your device's notification settings. The notification shows the appointment and its end time.

```text
Dentist 10:00-10:15, Housework block paused
10:00  vibrate mode on; no spoken announcements
10:15  Dentist ends
10:25  notification: "Dentist Appointment ended at 10:15 am. Report back when you're ready."
10:35  the same notification again
10:38  you resume -> spoken announcements return, Housework resumes
```

A block-end warning that falls due during a pause plays when you resume, with the time actually left. If the block ends before you resume, the block end announcement plays instead.

```text
Morning block ends 07:30, warning at 07:25
07:20  you pause
07:25  warning due -> silent
07:27  you resume -> "Morning ends in 3 minutes"

07:20  you pause
07:30  block ends during the pause -> "Morning ended"
```

A block that ends during a pause ends the pause and interrupts the step, the same as a running step.

```text
Workout block ends 10:00
09:50  you pause during Squats, 3 of 5 min elapsed
10:00  block ends -> pause ends; Squats is interrupted with 3 min elapsed
                     and resumes the next time it runs
```

```text
10:00  pause for 10 minutes
10:10  pause length runs out -> Dishes resumes
```

#### Undo

Undo reverses your latest done or skip of a step, with no time limit. Only the latest one can be undone. The undone step's countdown continues as if the done never happened. The step that started after it goes back to the Ready status, and its start is removed. Undoing a skip also takes it out of the skip count. Undo after the block ended starts nothing: the undone step gets the Interrupted status.

```text
09:00  Dishes starts
09:06  you confirm done by mistake   -> Counters starts
09:07  undo                          -> Dishes is current again, 7 min elapsed
                                        Counters back to Ready, its start removed
```

#### Background steps

A background step is a kind of step that sits between two steps of a task, such as "Dry, 90 min" between "Load dryer" and "Fold". A background step always has a normal step after it in the same task, so a task can never end with a background step. It differs from a normal step in these ways:

| | Normal step | Background step |
| --- | --- | --- |
| Runs in | the foreground, as the current step | the background, while the block runs other work |
| Needs you | yes | no |
| Ends | done, time runs out, or skip | only when its time runs out |
| Pause and appointments | its timer stops | its timer keeps running |
| After it ends | the next step starts at once | the next step returns when the current step ends |

When a background step starts, its task goes to the background, and Run My Day runs the block's other work in the foreground. When the background step's time runs out, the task returns when the current step ends, so the returning task does not cut the current step short. The task's resuming announcement plays, and its next step becomes the current step. A background step that ends during a pause returns its task when you resume.

```text
Laundry task
  Load washer   step, 5 min
  Wash          background step, 45 min
  Load dryer    step, 5 min
  Dry           background step, 90 min
  Fold          step, 10 min

09:00  Load washer starts
09:05  Load washer done -> Wash starts, Laundry goes to the background
       the block runs its next item: Tidy view, "Wipe counters"
09:50  Wash ends while "Wipe counters" is running
09:52  "Wipe counters" ends -> "Resuming Laundry", "Load dryer, 5 minutes"
       Load dryer becomes the current step
09:57  Load dryer done -> Dry starts, dryer done at 11:27
10:10  you pause
10:30  you resume
11:27  Dry ends on time -> Fold is ready
```

A background step has an "interrupt when done" setting, off by default. With it off, the task returns when the current step ends. With it on, the background step's end interrupts the current step at once. The interrupted step keeps its elapsed time and resumes later, as with any interruption.

```text
"Ride" background step, 12 min, interrupt when done
09:00  ride background step starts
09:05  "Write email" starts, 10 min
09:12  ride background step ends -> "Write email" is interrupted with 7 min elapsed
       the ride task's next step starts: "Go outside"
```

When a background step with "interrupt when done" ends during a pause, including an appointment's pause, its task's next step starts at once, during the pause.

```text
09:00  "Ride in 45 minutes", interrupt when done
09:30  Dentist starts -> paused, all sound stops
09:45  ride background step ends -> "Ride is here" plays now, during the appointment
```

You can extend a background step like any other step, such as when the ride is running late. Extending a background step adds time to it for this run only.

A task in the background returns when the current step of whatever is running ends, even after its block has ended: in free time, in another block, or in an on-demand run.

```text
Housework block 09:00-10:00
09:57  Dry starts, ends 11:27
10:00  block ends; Laundry stays in the background
11:27  Dry ends during the Work block -> when the current step ends,
       "Resuming Laundry", and Fold runs
```

Background steps take no foreground time, so they do not count toward a block's room. Only normal steps count.

```text
Housework block, 60 min: Laundry task, Tidy view (40 min of tasks)
Laundry: Load washer 5 + Wash (background) 45 + Load dryer 5
block room used: 5 + 5 + 40 = 50 min -> fits, 10 min spare
```

When several tasks in the background are ready when the same step ends, they return in the order their background steps ended. Background steps that ended at the same moment return in the order of the block's list.

```text
Laundry: Dry ends 10:30     Dinner: Roast ends 10:31
10:33  "Wipe counters" ends -> Laundry's Fold first, then Dinner's next step
```

When a task is in the background and the block has nothing else to run, the block ends and free time starts. The free time announcement gives the time the background step ends. When the background step ends, the task's next step starts at once, because no step is running.

```text
Housework block 09:00-11:00: Laundry task, Tidy view
09:57  Dry starts, ends 10:30
10:05  Tidy view has nothing left -> "Housework ended" -> "Free time until 10:30"
10:30  Dry ends -> Fold starts, outside the block
```

A reminder is an announcement that you set for a length of time from now or for a clock time. A reminder has no task. You can set a reminder at any time, including in free time. When the reminder's time comes, its announcement interrupts whatever is running.

```text
10:05  free time; you set a reminder "Ride is here" for 12 minutes from now
10:17  "Ride is here" plays and interrupts whatever is running

13:40  during the Work block; you set a reminder "Call the pharmacy" for 15:00
15:00  "Call the pharmacy" plays and interrupts the current step
```

You can also send the current task to the background for any length you choose. Run My Day inserts a temporary background step of that length before the current step, and the task goes to the background. When the background step ends, the current step returns with its elapsed time, and the temporary background step is deleted. Sending a task to the background is not a skip: the skip count does not change.

```text
"Call dentist" task:  Call
you send the task to the background for 30 min  ->  [background step 30 min, temporary]  Call
30 min later                 ->  Call returns when the current step ends; the temporary background step is deleted
```

#### Interruptions

Each step has an elapsed time. A block end, an appointment, your own stop, or a background step with "interrupt when done" can interrupt a running step. A view limit never does. An interrupted step resumes later with its elapsed time. To determine whether a step could be completed within the remaining time, Run My Day uses the step's estimate minus its elapsed time, not its full estimate. A loop's real time, which learned estimates use, is its total elapsed time across interruptions, excluding paused time.

```text
Write report, step "Draft" (estimate 30 min)

Mon  Work block ends at 12 min   -> Draft stops, 12 min elapsed, 18 min left
Tue  Work block starts           -> Draft resumes at 12 min
     done at 31 min total        -> real time for learning: 31 min
```

#### Groups

A task or a session can put consecutive steps into a group. A group contains only steps and other groups, nested to any depth. A group can loop a set number of times. Each loop runs every item of the group in order, with their own loops. A group's estimate is the sum of its items' estimates times its loop count.

```text
Tabata task
  Group "Set"              x 3 loops
    Group "Round"          x 8 loops
      Step "Work"  20 s
      Step "Rest"  10 s
    Step "Set break"  60 s

runs: 8 x (Work, Rest), Set break, three times
estimate: ((20 s + 10 s) x 8 + 60 s) x 3 = 15 min
```

#### Loops

A step can loop a set number of times, such as 3 sets of 10 push-ups. A loop count is at least 1, where 1 means no loop, with no maximum. A step's estimate covers one loop. A looped step or a looped routine entry counts as its estimate multiplied by its loop count.

```text
Step "10 push-ups", estimate 2 min, x 3 loops -> counts as 6 min
```

Done, Skip, and Extend act on the current loop of the current step only. Done or Skip ends that loop, and the next loop or the next step starts. Extend adds time to that loop only. No action ends a whole loop of a routine entry at once: you skip each remaining step of it.

```text
Workout routine
  Circuit routine            x 3 loops
    Push-up task
      Step "10 push-ups"     x 2 loops
    Squat task
      Step "20 squats"

round 2, first "10 push-ups":  Skip -> the second "10 push-ups" starts
round 2, second "10 push-ups": Done -> "20 squats" starts

Core routine
  Plank task
    Step "Plank", 1 min      x 3 loops
loop 1: Extend 30 s -> loop 1 is 1 min 30 s; loops 2 and 3 stay 1 min
```

#### Learned estimates

A step has a learned estimate setting. With it on, a step's estimate is a trimmed average of the real times of its latest 5 completed loops: Run My Day drops the highest and the lowest time and averages the rest. Learning starts once a step has at least 3 completed loops. A task's or session's estimate stays the sum of its steps' estimates.

| Completed loops | Real times (min) | Kept | Estimate |
| --- | --- | --- | --- |
| 3 | 8, 10, 40 | 10 | 10 |
| 4 | 8, 10, 12, 40 | 10, 12 | 11 |
| 5 | 8, 9, 10, 12, 40 | 9, 10, 12 | 10.3 |

### Metric

A metric is a measured value. A step can record a metric value. You can also add, edit, or remove metric entries directly.

A metric has one of three kinds: count, balance, or interval.

- A **count** metric adds up its entries over a window, such as water drunk or push-ups done.
- A **balance** metric tracks a running amount, such as pills left. Each entry is a change, positive or negative, or a set entry with an absolute value. The current value is the latest set entry plus every change after it. A new balance metric starts from a set entry that you record. You correct a balance with another set entry.

Every task, step, and routine also has automatic metrics, computed from the activity log with no entries to record: time spent, from the real times of its runs, completions, and misses. Conditions, habits, and goals can use them like any other metric.

A step is missed for a day when its task was due that day, the step's unlock conditions were met, and the day ended with the step neither done nor skipped. A miss is judged only at the end of the day. A step done later the same day is not missed. A step done on a later day records a miss on its due day and the completion on the day it is done. A task is missed for a day when any of its steps is missed that day, and it counts at most one miss a day. A routine is missed for a day when any of its tasks is missed that day. A miss is recorded for one-time and recurring tasks alike, whatever a repeat's "if missed" setting.

```text
"Morning meds", due daily; Tuesday you do nothing
  Take vitamin D   no condition                 -> missed
  Take iron        Mon, Wed, Fri only           -> not missed: condition unmet
  Order more iron  iron pills left below 30     -> not missed: 60 pills left
  -> "Morning meds" is missed on Tuesday: 1 miss

Wed 21:00  you take vitamin D, late but the same day -> not missed
Thu 08:00  you take Wednesday's iron -> Wed: miss; Thu: completion
```

```text
Habit "meditate at least 10 min a day"
  uses the automatic metric: time spent on the task "Meditate"
Mon  Meditate ran 12 min -> passed
Tue  Meditate ran 6 min  -> missed
```

Time spent and completions also add up by category and by tag. A run counts for the category and the tags its task had when it ran. A tag's total includes every tag nested under it.

When you rename a tag or a category, you choose whether past runs take the new name or keep the old one. With "keep the old one", the old name stays on past runs, and the new name applies from the rename on.

```text
Mon  "Run 5k" ran 30 min, tagged Cardio
Wed  you retag "Run 5k" as Exercise
Fri  time spent this week: Cardio 30 min, Exercise 0 min

Rename "Cardio" to "Endurance", past runs take the new name
  -> Endurance 30 min
Rename "Cardio" to "Endurance", past runs keep the old name
  -> Cardio 30 min; later runs count for Endurance
```

A metric has a measurement dimension, such as volume or mass. An entry in a standard unit is stored as you entered it, such as 16 fl oz, and is converted when a rule or a display needs another unit of the same dimension, such as ml. A custom unit is a named amount of a standard unit, such as "bottle of water" = 16 fl oz. You define a custom unit once in your settings, and every metric with the same dimension can use it. An entry in a custom unit is converted to its standard unit when it is recorded, so a later change to the custom unit does not change past entries.

```text
"bottle of water" = 16 fl oz
Mon  you log 2 bottles -> recorded as 32 fl oz
Fri  you change "bottle of water" to 20 fl oz
     Monday stays 32 fl oz; 2 bottles logged now -> 40 fl oz
```

An **interval** metric records a stretch of time, such as sleep or fasting. Each entry has a start and an end, and its duration is computed from them. A step records an interval entry from its start time and its done time. You can also enter one directly. Conditions, habits, and goals can use the average start time, the average end time, or the average duration over a window.

```text
"Sleep", interval
Mon  23:10 -> 06:50   7 h 40 min
Tue  23:40 -> 07:00   7 h 20 min
week: average start 23:25, average end 06:55, average duration 7 h 30 min
Habit "average bedtime before 23:30 over 7 days"
```

A metric condition on a balance metric compares the current value, such as "iron pills left below 30". A balance metric is most useful for an amount that is hard to count by hand, such as pills in a bottle of 90.

```text
"iron pills left", balance
Jan 1    set 90                       -> 90
Jan 2    Take iron: -1                -> 89
...
Mar 3    Take iron: -1                -> 29   "Order more iron" unlocks
Mar 9    new bottle arrives: +90      -> 117
```

A metric condition has four parts:

- **Metric:** any metric. An automatic metric can be filtered by category, tag, task, routine, or step.
- **Window:** one day, any N days, or a calendar week or month.
- **Combination:** how the entries in the window combine: total, count, average, latest, highest, lowest, or spread. Spread is the highest value minus the lowest value, and it works on every value type, including a time of day.
- **Range:** a minimum, a maximum, or both.

A habit level, a goal, or a move-up or move-down condition can have several metric conditions, and it passes only when every one passes. Each metric condition shows its current value in the metric's display unit.

```text
Habit "steady sleep", both must pass:
  Sleep start time, any 7 days, spread, at most 30 min
  Sleep duration,   any 7 days, average, at least 7 h
Weight, one day, latest, at most 175 lb
```

Each metric on a step has one recording mode:

| Mode | When the step is done |
| --- | --- |
| Automatic | records a fixed value with no question, such as 10 push-ups |
| Prompt | asks for the value; the next step starts after you answer |

```text
Step "Push-ups", metric "push-ups", mode Prompt
07:02  you confirm done
07:02  "How many push-ups?"
07:02  you answer 12  -> records 12
07:02  "Squats, 2 minutes"  -> the next step starts only now
```

With nagging on, an unanswered prompt repeats:

```text
Push-ups, nagging on, every 30 s
07:02     "How many push-ups?"
07:02:30  "How many push-ups?"
07:02:40  you answer 12 -> records 12, nagging stops, next step starts
```

Steps record metrics. Loops do not. A step records its metrics every time it ends. Looping repeats the step, and each repetition ends the step, so each repetition records. With an Automatic metric, every repetition records the same fixed value. With a Prompt metric, each repetition can record a different value.

```text
Step "10 push-ups", x 3 loops, metric "push-ups", mode Prompt
step ends (1st) -> "How many push-ups?" 10
step ends (2nd) -> "How many push-ups?" 9
step ends (3rd) -> "How many push-ups?" 7    -> 3 entries
```

A step records its metrics however it ends: when you confirm done, or when its time runs out without "wait for done". The next step starts only after every metric of the step is recorded. A prompt is answered with its value only.

### Habit

A habit tracks a metric for unplanned behavior, logged after the fact. You log it when it happens, such as logging 24 oz each time you finish a water bottle. A habit's metric values come from free entries and from steps. A habit creates no tasks. A habit updates automatically from metric values. You never tick off a habit directly.

A habit can have nudges: announcements during the day that compare your progress with the active level's condition, such as "30 of 60 oz, and it's 3 pm". Each habit has a nudge frequency setting, which can be never.

A habit can have levels. Each level has its own condition, and move-up and move-down conditions move the habit up or down automatically. For example, a water habit starts with the condition "60 oz or more in any 1 day". After 7 days in a row that meet the condition, it moves to 70 oz, then 80 oz, then 100 oz, which is the top level. Habit levels follow the same rules as progression levels: move-down conditions are optional, the top level has no move-up conditions, and the bottom level has no move-down conditions. A habit level's number is its position. Goals and conditions point at a habit level itself, never at its number.

A habit level's condition is a metric condition over a sliding window of N days, weeks, months, or years, such as "gym 3 times in any 7 days". Each habit level sets its own condition, including its own window. For example, a gym habit's level 1 is "gym 3 times in any 7 days", and its level 2 is "gym 12 times in any 30 days".

Each day passes or misses, based on the window that ends that day. A day or another period counts as passed or missed only once it is finished. The current period is shown as in progress and never counts as a miss. A finished period with no entries is missed, and the miss allowance applies to it like any other miss. The streak is the number of passing days in a row. The percentages are the share of passing days.

A habit shows:

- its current streak
- the percentage of successful days this week, this month, and this year

A level change never breaks a streak. Each habit has a miss allowance: a number of missed days allowed in a window, such as 1 per 7 days, without breaking the streak. The allowance is 0 by default. A missed day beyond the allowance breaks the streak. A missed day within the allowance keeps the streak but does not add to it.

```text
Water habit, miss allowance 1 per 7 days
Day 1-20  passed        -> streak 20
Day 21    missed        -> streak 20 (1 miss in 7 days)
Day 22    passed        -> streak 21
Day 24    missed        -> 2 misses in 7 days -> streak 0
```

A habit never finishes. Archiving a habit stops tracking. Unarchiving it shows all its past results again, because Run My Day keeps its metric entries.

### Goal

A goal has a condition. A goal completes the first time its condition passes, and it is then done. A deadline is optional. A deadline is the date by which the goal's condition should pass. A goal with a deadline shows its deadline and the days left, such as "Push-ups at level 5: 29 days left".

A goal shows its progress as a percentage. How the percentage is computed depends on the goal's condition.

| Goal | Now | Progress |
| --- | --- | --- |
| run 100 km total | 40 km | 40% |
| a 30-day water streak | 18 days | 60% |
| push-ups at level 5 | level 3 | 60% (level 3 of 5) |

### Achievement

An achievement is a reached goal or a level move up in a progression or a habit. A goal becomes an achievement when its conditions pass. A move up becomes an achievement only the first time it reaches that level.

```text
Nov 1   L2 -> L3   achievement "Reached L3"
Nov 10  L3 -> L2   (move down)
Nov 20  L2 -> L3   no new achievement; L3 is already the highest level reached
```

Level moves, reached goals, and new achievements are announced at the start of a block. A setting in your app settings chooses which block: the first block of the day or the last block of the day, the last by default.

```text
overnight: water habit L2 -> L3, achievement "Reached L3"
Morning 07:00, Evening 19:00, setting: last block of the day
19:00  "Starting Evening Block." then "Water reached level 3."
```

Level moves, reached goals, and new achievements are announced:

- when the step that met the condition ends, for a condition judged when a step ends
- at the first block start after a set time, for a condition judged at the start of the next day. The time is a setting in your app settings, 12:00 by default.

Every level move, reached goal, and achievement is also shown in the app.

```text
07:40  you finish "Run 5k"; your total reaches 100 km
       -> "Goal reached: run 100 km"
Tue    the water habit passes its 12th day
Wed 12:30  "Lunch" starts, the first block after 12:00
       -> "Water reached level 3."
```

Each achievement has a trophy image. An achievement shows the conditions that were met, the metric entries and daily results that met them, and the level or goal as it was when reached.

Run My Day ships built-in goals with fixed conditions, such as a 30-day streak. A reached built-in goal becomes an achievement in the same way as your own goals.

### Music library

Each device scans its own music folders into its own catalog. A device scans only when you press Scan. Each device has at most 20 music folders. Run My Day reads each file's tags, such as artist, title, album, genre, year, BPM, key, language, mood, and length, and never writes them. A file with a missing tag is still added, with that tag blank.

Playlists and play history sync between your devices. Each device matches a playlist track to its own file by tags, length, and file name. A file that matches all of them is an exact match. Otherwise, the device plays the closest file and marks the track as an inexact match. An inexact match keeps its playlist places and its play history. The library has an Inexact matches section that lists every inexact match on the device, with the playlists that include each track. Each playlist also marks its inexact matches. A track stays in the section and keeps its mark until you pick the right file or accept the match. A device skips the track only when its catalog has no file close enough to match.

A static playlist is an ordered list of tracks. A dynamic playlist is a saved filter with a sort and a limit, and it follows the catalog: its tracks are the matching tracks each time it plays. Filters combine with AND and OR, up to 3 levels deep. The limit is a number of tracks or a number of minutes.

A track counts as played once at least half of it has played, whatever its length. Dynamic playlists can filter and sort by play count and last played time.

You can export a playlist as an M3U file on a device. The file is UTF-8, starts with an `#EXTM3U` line, and lists the device's file path for each track. A device leaves out each track with no matching file.

You can import an M3U file on a device as a new static playlist. Each path in the file adds the catalog track for that file, in the file's order. The import lists each path with no file in the device's catalog and leaves it out.

```text
Phone: Music/Eye of the Tiger.mp3      Laptop: Rock/Survivor - Eye of the Tiger.flac
Playlist "Workout" includes "Eye of the Tiger" by Survivor
-> the phone plays the MP3, the laptop plays the FLAC

You rename the phone file to "Music/Gym/01 - Eye of the Tiger.mp3". The tags are unchanged.
-> after the next scan, the phone plays it as an inexact match, with its 12 plays kept
-> "Workout" marks the track, and the library's Inexact matches section lists it, until you accept the match

Dynamic playlist "Fresh rock": genre is Rock AND not played yet, sorted by date added, limit 60 min
```

### Guidance

Run My Day always guides you through your day. It guides you with announcements, background music, vibrations, and notifications. Each announcement plays the list of sounds, speech, and vibrations set for it, and the sound mode sets what can play.
You can start any routine, task, or session on demand, outside the calendar. Run My Day works without a blocks calendar.

### Blocks started by hand

You can start a block by hand, with a length, without a calendar event. An on-demand run of a routine, task, or session is also a block, with its estimate as its length. A block started by hand follows every block rule for its length: the overbooked announcement, the block-end warning, the block end, and unfinished tasks staying due.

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

### Running device

One device runs your day at a time. The running device plays every announcement and runs every step. Every other open device shows the run and plays nothing. "Run here" on another device makes it the running device. The running device stays the running device until you press "Run here" on another device. When the running device goes down, no other device takes over until you press "Run here" on it.

```text
Phone is the running device; the laptop is open
07:00  Morning starts on the phone; the laptop shows it, silent
07:10  the phone's battery dies -> downtime
07:12  you press "Run here" on the laptop -> the laptop runs Morning
next day 07:00  Morning starts on the laptop
```

### App downtime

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

### Unscheduled tasks

A session is unscheduled when no block's routine contains its progression. This is the only check for a session, because a session has no due date. A progression with its rotation on a rest day is never checked, because no session is due.

A task is unscheduled when no block event before its due date is calculated to reach it. It is unscheduled in any of three ways:

- **No block:** no block's task view filter matches it, and no block's routine contains it.
- **Not on the calendar:** a block could reach it, but no event for that block comes before its due date.
- **Overbooked:** block events before its due date could reach it, but the work ahead of it fills those events before it is reached.

The unscheduled window is a setting in your app settings: 7 days by default, at least 2 days, at most the calendar read window. Run My Day checks all three for each task that is overdue or due within the unscheduled window. It checks a task without a due date only for no block. It checks a task due later than that once its due date comes within the window. For an overdue task, "before its due date" means within the unscheduled window. For a task with a start date, or a task in a project with a start date, only block events between the start date and the due date count. Run My Day does not check a locked task until it unlocks. It never checks a task with the Backlog status.

```text
unscheduled window 7 days; today: Nov 1      Nov 8 (+7 days)
|--------------------------------|
  Renew tag, due Nov 4    -> checked: a block must reach it by Nov 4
  Pay rent, due Nov 20    -> not yet; checked from Nov 13
  Overdue: Call Joe       -> checked: a block must reach it by Nov 8
  Fix sink, no due date   -> checked for "No block" only
```

### Free time

Free time is time with no block running, no appointment, no unmatched block event, and no on-demand run. Run My Day announces each stretch of free time with its end and the next event, or as "for the rest of the day" when nothing else is on the calendar. No task starts in free time by schedule, not even a due or overdue task. The only work that runs in free time is a task in the background returning to run its next step, or something you start on demand.

```text
07:00-07:18  Morning block runs
07:18-08:00  free time   "Free time until 08:00, then Work"
08:00-09:00  Work block
09:00-09:30  Dentist, an appointment, not free time
09:30-       free time   "Free time for the rest of the day"
```
