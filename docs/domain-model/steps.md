# Step

A step is a small unit of work inside a task or a session. Steps run in order. Every step has an estimate. A step can record a metric value. Metrics attach to steps, not tasks.

A step's estimate is at most 24 hours. Longer work splits into several steps, so each step fits into a day's blocks.

```text
Step "Write the report", estimate 24 h          -> accepted
Step "Write the report", estimate 24 h 0 m 1 s  -> refused
```

A step can have a list of unlock conditions, the same as a task, with the same setting for whether it unlocks when all of its conditions are met or when any one of them is met. A step with an unmet condition is passed over in the run, with no announcement. A task's or session's estimate for a run counts only the steps with met conditions when the run starts.

```text
"Morning meds"
  Take vitamin D    no condition
  Take iron         time window: every week, Mon, Wed, Fri
  Order more iron   metric: iron pills left below 30

Tue, 60 pills left -> runs "Take vitamin D", estimate 1 min
Mon, 29 pills left -> runs all three steps
```

A step can be copied. Copied steps can be pasted into any task. They paste before a step, after a step, or at the end. They keep the order they had in their list. Each pasted step is a new step. It has every setting of the copied step.

```text
Clean kitchen: Dishes, Counters, Floor
copy Floor and Dishes, paste after Counters
-> Dishes, Counters, Dishes (new), Floor (new), Floor
```

A pasted step joins the group of the step it is pasted next to. A step pasted at the end is in no group. A group can be copied too, as the Groups section describes.

## Running steps

Exactly one step is current at a time. It stays current until you confirm it done, its time runs out without "wait for done", you skip it, you send its task to the background, the time of its view is up, or an interruption stops it.

The run screen of every running step has a button that opens the page of that step. The run goes on while you look at the page.

Each step has a "wait for done" setting, on for a new step. With it off, the next step starts when the step's time runs out. With it on, the step counts into overtime until you confirm it is done. Confirming sets the step's real end time. The last step of a task follows its own setting too. When the last step has wait for done off, the task completes when that step's time runs out.

```text
Pack gym bag, estimate 5 min, wait for done

0 -------- 5 min -------- 7:15
           countdown 0    you confirm done -> overtime +2:15, real time 7:15
```

You see the next step with its time immediately after you press "Done" or "Skip". A press of "Done", "Skip", or "Skip the whole task" does nothing when less than 0.3 seconds have passed since the last of these presses that counted. So a double press never ends the next step by accident.

```text
Dishes, then Counters, then Floor
09:06:00.0  you confirm Dishes done    -> Counters starts
09:06:00.2  you press Done again       -> nothing happens, Counters goes on
09:06:01.0  you confirm Counters done  -> Floor starts
```

While a run plays, it shows when it will end: now, plus the current step's time left, plus the estimates of the steps after it. A step in overtime has no time left. A step that ends early moves the end time earlier. Overtime and a pause move it later, because the clock runs while the current step's time left stays the same. An extension moves it later by its length. Skipping the current step takes its time left out, and skipping a later step takes its estimate out.

```text
07:30  run starts: Make bed 5 min, Shower 10 min, Dress 5 min -> ends 07:50
07:33  you confirm Make bed done, 2 min early                  -> ends 07:48
07:43  Shower's time runs out, Dress starts                    -> ends 07:48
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

| Announcement      | Setting is stored on                                     |
| ----------------- | -------------------------------------------------------- |
| Block start       | the block                                                |
| Overbooked        | the block                                                |
| Block-end warning | the block, with a lead time of any positive length       |
| Block end         | the block                                                |
| Resuming          | the task                                                 |
| Step start        | the step                                                 |
| Routine start     | the routine                                              |
| Routine complete  | the routine                                              |
| Free time         | your app settings, because free time belongs to no block |

```text
07:00  "Morning block"               block start, set on the block
07:00  "Morning routine"             routine start, set on the routine
07:00  "Shower"                      step start, set on the step
07:15  "Morning routine complete"    routine complete, set on the routine
08:00  "Free time until 09:00"       set in app settings
```

Announcements never overlap. One that falls due while another plays starts half a second after the other ends. This also holds for the default sound. Announcements due at the same moment play in this order: block end, block start, overbooked, routine complete, routine start, resuming, step start, block-end warning, time-left warning, halfway, next up, nag.

```text
Stretch, 10 min, halfway on, time-left warning 5 min; the block ends at 07:30

07:25  three fall due at once -> 1. block-end warning
                                 2. "5 minutes left"
                                 3. "Halfway through Stretch"
```

```text
Morning routine, whose first step is Make bed

07:00:00.0  "Morning routine"   lasts 1.5 seconds
07:00:02.0  "Make bed"          half a second after "Morning routine" ends
```

When the speech of an announcement is not ready at the moment the announcement starts, a default sound plays in its place. The speech is never said late.

```text
Dishes starts at 07:00:00, and its speech is ready at 07:00:03

07:00:00  the default sound   <- in place of "Dishes"
07:00:03  nothing             <- the speech came too late
```

Each device makes the speech of announcements ahead of time and saves it. It also saves the voice that makes the speech, which takes 350 MB. You set a limit for the space that both take together. Each device has its own limit. You set it in steps of 100 MB. It is 600 MB until you change it. The lowest limit is 400 MB, and the highest limit is the space that the browser allows. The saved speech and the voice never take more space than the limit. Sizes of 1,000 MB or more show in GB, such as "1.2 GB".

The app first makes the speech that you need first, in this order:

1. the current run and the tasks in the background
2. the paused runs
3. the events and blocks on your calendar, the earliest first. For each block, that is what you hear about the block itself and the steps that fit in it. For each event, it is the end of the free time before it.
4. the other routines
5. the other tasks

During a run, you see the row "Announcements" while the app prepares speech. When the space is full, you no longer see this row.

When the space is full, the app keeps the speech that you need first. It removes the speech that you need last, and makes it again before you need it. When a text no longer exists, such as after you archive its task, the app removes its speech right away. When you lower the limit, the app removes speech right away, until the rest fits. When you raise the limit, the app makes the missing speech.

```text
The space is full. "Water the plants" belongs to a weekly routine.

Monday    no block with the routine is on the calendar that the app read
          -> the app removes the speech of "Water the plants"
Thursday  the app reads a block with the routine, on Saturday
          -> the app makes the speech of "Water the plants" again
Saturday  the block starts, and you hear "Water the plants"
```

You pick the default sound from ten sounds: Correct, Toast, Success, Phone, Wine glass, Game chime, Chime, Swift gesture, Emergence, and Magic. The default sound is Correct until you pick another one. The picked sound is the same on all your devices.

You set two volumes, from 0% to 100%: the volume of the voice, and the volume of the default sound. Each one is 100% until you change it. The volume of the voice changes only the speech, and the volume of the default sound changes only the default sound. Neither one changes how loud the music is.

Each device has its own two volumes. When you change a volume on one device, your other devices keep theirs.

```text
You set the voice to 60% on the phone          -> the phone speaks at 60%, the laptop at 100%
You set the default sound to 30% on the phone  -> the phone plays it at 30%, the laptop at 100%
You pick "Toast" on the phone                  -> the phone and the laptop play "Toast"
```

When the app creates speech, it makes each sentence as loud as possible without crackling. At 100%, you hear the speech as loud as the app created it.

```text
The loudest moment of a sentence is at 45% of the highest level   -> the app raises it to 95%
The loudest moment of a sentence is at 120% of the highest level  -> the app lowers it to 95%
A sentence is silent                                              -> it stays silent
```

In the settings, you can play a test sentence, "This is how loud the voice is.", at the volume of the voice.

You can also choose a sound file of your own as the default sound. The device keeps a copy of it, and only that device plays it. Your other devices keep the sound that you picked from the ten. Each device has at most one sound of your own, and a new file replaces it. When you pick one of the ten sounds again, your own sound stays in the list. When a device loses its copy of your own sound, it plays the sound that you picked from the ten.

A sound file of your own can have any length. When it is longer than 6 seconds, only its first 6 seconds play, and the sound fades out in the last of these seconds.

```text
You pick "Magic" on the phone          -> the phone and the laptop play "Magic"
You choose "Doorbell.mp3" on the phone -> the phone plays "Doorbell.mp3", the laptop plays "Magic"
You pick "Toast" on the laptop         -> the phone plays "Doorbell.mp3", the laptop plays "Toast"
You pick "Phone" on the phone          -> the phone and the laptop play "Phone"

"Doorbell.mp3" lasts 60 seconds
0 s to 5 s  you hear it
5 s to 6 s  it fades out
```

You can change the sound and the volumes during a run. You hear another sound the next time the default sound plays. You hear another volume right away, also in the middle of an announcement.

You can try out the test sentence and each default sound in the settings, also while a run is paused. The run then stays paused. A sound that you try out never overlaps an announcement: it starts half a second after the announcement ends, and an announcement that falls due waits until half a second after the sound ends. When you try out another sound, the first one stops.

Every announcement's text is a template you can edit. A template is limited to 200 characters, so an announcement lasts under about 15 seconds of speech. Each announcement has its own variables:

| Announcement      | Variables                                               | Default template                                                                                             |
| ----------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Block start       | block name, end time                                    | "{block name}"                                                                                               |
| Overbooked        | block name, minutes over                                | "{block name} is overbooked by {minutes over}"                                                               |
| Block-end warning | block name, time left                                   | "{block name} ends in {time left}"                                                                           |
| Block end         | block name                                              | "{block name} ended"                                                                                         |
| Routine start     | routine name, estimate                                  | "{routine name}"                                                                                             |
| Routine complete  | routine name                                            | "{routine name} complete"                                                                                    |
| Resuming          | task name                                               | "Resuming {task name}"                                                                                       |
| Step start        | step name, estimate, task name, loop number, loop total | "{step name}"                                                                                                |
| Halfway           | step name                                               | "Halfway through {step name}"                                                                                |
| Time-left warning | step name, time left                                    | "{time left} left"                                                                                           |
| Next up           | next step name                                          | "Next: {next step name}"                                                                                     |
| Nag               | step name, overtime                                     | "{step name} is over time"                                                                                   |
| Free time         | end time, next event                                    | "Free time until {end time}, then {next event}", or "Free time for the rest of the day" when nothing follows |

A loop number has no announcement of its own. To say it, you add a step with a step start template that uses the loop number and loop total variables, and you place that step wherever the number should be said. The variables refer to the nearest loop that contains the step.

A count at the start of each round:

```text
Circuit task
  Group "Circuit", x 3 loops
    Round    step, 2 s, template "Round {loop number} of {loop total}"
    Squats   step, 1 min
    Lunges   step, 1 min

07:00:00  "Round 1 of 3"
07:00:02  "Squats"
07:01:02  "Lunges"
07:02:02  "Round 2 of 3"
```

A count after each completed rep:

```text
Breathing task
  Group "Breath", x 10 loops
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

Each of a step's announcements plays an ordered list that you build on that step: any number of sounds, the announcement's speech, and vibrations, in any order. The first item plays on the announcement's mark. Each next item starts when the one before it ends. The app calls the speech in this list "Announcement". The list holds it at most once. You can remove it, and add it again. A new step plays only the announcement when it starts. A step with an empty list plays nothing when it starts. These lists are separate from background music.

```text
Step "Plank", step start announcement
0.0 s  sound "whistle"         <- first item, on the start mark
0.8 s  "Plank"
2.1 s  sound "ticking clock"
```

A sound in the list is one of these:

- one of the ten built-in sounds, which are the same ten that you pick the default sound from
- a sound of your own, from the tab "Sounds" in Music, as the music library describes
- a music track from your library

A sound of your own and a music track stop after 6 seconds, in the same way as your own default sound. A device skips a sound when it has no file for it, and the next item plays at once. In the list, a track without a file has a red warning icon, as in a playlist. A sound of your own without a file shows "Not on this device". The volume of the voice changes how loud the announcement in the list is. The sounds in the list always play at full loudness.

A vibration is one short buzz of half a second. You feel it on an Android phone while the app is on the screen. Another device skips it, and the next item plays at once.

An announcement that falls due while a list plays starts half a second after the whole list ends. When the speech is not ready at the moment the list starts, the default sound plays in the place of the speech.

```text
Step "Plank" plays: sound "whistle", its announcement, sound "ticking clock"

This device has no file for "whistle"  -> 0.0 s  "Plank"
                                          1.3 s  sound "ticking clock"
The speech is not ready                -> 0.0 s  sound "whistle"
                                          0.8 s  the default sound
                                          then   sound "ticking clock"
```

A pause stops the list. When you resume, the list plays again from its first item. The list plays again in each loop of the step. A change to the list during a run applies from the next run.

When you turn off the step start announcement, nothing in the list plays. The step keeps its list for when you turn the announcement on again. You cannot change the list of a done step, or of a step in a Done, Canceled, or Archived task.

Background music goes on while the list plays, in the way that routines.md describes for an announcement. An empty list does not change the music. A music track that plays in a list is not in the music bar, and it does not count as a play.

The block-end warning gives the time that is left. Its length can be any positive length, with no upper limit. When the block has less time than that length from the start, the warning plays at the start of the block, with the time that the block has. When you change the calendar during the block, so that less time is left than the length of the warning, the warning plays at once. A warning that plays late gives whole minutes, rounded down. With less than a minute left, it is "Morning ends in less than 1 minute".

```text
Morning block 07:00-07:30, warning 5 minutes before the end
07:25  "Morning ends in 5 minutes"

Morning block 07:00-07:03, warning 5 minutes before the end
07:00  "Morning", then the routine and the step, then "Morning ends in 3 minutes"

Morning block 07:00-07:30, warning 5 minutes before the end
07:20  you move the end of the event to 07:23  -> "Morning ends in 3 minutes"
```

You hear the name of a block at each start, also when the block has nothing to run. A block with nothing to run does not end, so it has no block end announcement. Its time is free time, as free-time.md describes. When a block starts again within the same event, you hear its name again. The overbooked announcement plays only at the first start.

```text
Morning block 07:00-07:30, with nothing to run
07:00  "Morning", then "Free time until 08:00, then Work"
```

A block keeps the announcement settings that it had when it started. A change of these settings counts from the next start. The running device announces only what falls due while the app is open.

A new block starts with block start, overbooked, and block end on, and with the block-end warning on, 5 minutes before the end. The free time announcement is on by default. A new routine starts with routine start and routine complete on. A new task starts with resuming on. A new step starts with its step start announcement on.

When a task returns to the foreground partway through, its resuming announcement plays, then its next step's start announcement, each by its own setting. This happens when a view's next run continues the task, when a task in the background returns, and when an interrupted step resumes.

```text
Work block list: 1. Deep work view (limit 30 min)  2. Email view (limit 1 task)  3. Deep work view
09:00  Deep work: Write report steps 1-3, 10 min each, then the limit is reached
09:30  Email: "Reply to Sam"
09:35  Deep work again: "Resuming Write report", then "Draft"
```

A step with step start, all warnings, and nagging off is silent: no announcement plays for it.

```text
Workout routine
  Squats            step start on    "Squats"
  Put weights down  step start off   (silent 30-second filler step)
  Lunges            step start on    "Lunges"
```

Confirming done before a step's time runs out ends the step early, records its real time, and starts the next step.

```text
Dishes, estimate 10 min

0 ------ 6 min ------ 10 min
         you confirm done -> real time 6 min, next step starts now
```

## Extend

Extend adds time to the current step's countdown for this run only. The step's estimate does not change. Its real time, including the extension, still feeds learned estimates. An extension can be any positive length, in seconds, minutes, or hours. Extending a step in overtime gives it that much time from now. When an extension runs out, the step follows its own nagging setting, with no extra announcement.

```text
Pack gym bag, estimate 5 min, wait for done

0 ------ 5 ------ 7 min      at +2:00 overtime you extend by 5 min
                  |--- 5 ---| countdown ends at 12 min
```

You can extend a step during a pause. The run stays paused, and a pause with a length still ends when it was set to end. No length is suggested when you enter your own, so the length is empty until you enter one.

```text
Dishes, estimate 10 min
07:04  you pause for 10 minutes, with 6 min left  -> resumes at 07:14
07:06  you extend by 5 min                        -> 11 min left, still paused
07:14  the pause runs out                         -> Dishes resumes with 11 min left
```

An extension belongs only to the step that is current when you add it, and it never carries over to the next step. A step that does not wait for done ends when its time runs out, so you can no longer extend it then.

## How a task ends

A step has one of five fixed statuses:

| Step status | Meaning                                                             |
| ----------- | ------------------------------------------------------------------- |
| Ready       | The step has not run in this pass of its task.                      |
| Current     | The step runs in the foreground.                                    |
| Background  | The step is a background step, and its time is counting down.       |
| Interrupted | The step stopped partway and resumes later with its elapsed time.   |
| Done        | The step ended when you confirmed it done or when its time ran out. |

```text
Laundry, partway through
  Load washer   Done
  Wash          Background
  Load dryer    Ready
  Dry           Ready
  Fold          Ready
```

A step ends as Done. An interrupted step is not ended: it resumes later. A task completes by itself once every step is done, and gets the Done status. You can also complete a task by hand while some of its steps are open.

Skip exists only during a run, and it goes to the next thing. Skipping a step starts the next step, and skipping a task starts the next task. A skip changes nothing on the task: what you skipped stays not done, and the next run plays it. A skip records no real time and does not feed learned estimates. During the run, the page of steps marks what you skipped.

Outside a run, you can set a step to Ready or Done by hand. The Current, Background, and Interrupted statuses come only from a run.

You can start a step by hand, outside a run. It is an on-demand run, with no end time, as blocks.md describes. The step can start before its task is due. It follows its own "Wait for done" setting, and you can pause and resume it, the same as in any run. When the step ends, its real time is recorded without the question about the time spent. Paused time is left out.

```text
"Buy stamps", estimate 20 min, wait for done on
14:00  you start the step
14:35  you confirm done -> the step is Done with 35 min real time

"Buy stamps", estimate 20 min, wait for done on
14:00  you start the step
14:10  you pause
14:16  you resume
14:41  you confirm done -> the step is Done with 35 min real time
```

You can also start a whole task by hand. It plays its open steps in order, with every loop that is left. A step that you start alone plays the loops that are left too, but a step in a group plays for one round, and its other rounds stay for later.

```text
Group "Core", x 3 loops, with the steps "Plank" and "Rest"
  you start "Plank" by hand, and it ends  -> 1 of 3 loops of "Plank", and "Plank" stays Ready
  you start the task by hand              -> "Rest" plays its first round, then both steps play
                                             rounds 2 and 3
```

A step that runs in the background goes to the background when you start it by hand, and its run waits until it ends.

```text
Laundry: Load washer 5 min, Wash 45 min in the background, Load dryer 5 min
10:00  you start "Wash" by hand -> Wash goes to the background, and its run waits
10:45  Wash ends                -> Wash is Done with 45 min real time, and its run is complete
                                   "Load dryer" does not play
```

"Start a timer" is a shortcut. You give a name and a length. Run My Day creates a one-time task with the Ready status and one background step of that length. You can start it at once, or first edit the task like any other, such as to add steps, sounds, or a metric, and then start it. A background step is not a run, so starting a timer pauses nothing, and whatever else is running stays in the foreground. When the background step ends, its announcements play, and the task completes like any other.

```text
14:00  you start a timer: "Laundry", 45 min
       -> task "Laundry", background step 45 min, started at once
14:00  "Write report" keeps running
14:45  "Laundry is done" -> Laundry is Done
```

When you forgot to start a step, you can mark it done by hand instead. Run My Day then asks for the time spent. The step's current estimate is the suggested answer: its learned estimate when it has one, and its own estimate otherwise. You can accept it, enter another time, or leave it empty. An empty answer records the step as Done with no time spent. The task completes once every step is done, the same as in a run. A step that is already done cannot be marked done again, and it keeps its time spent.

```text
15:00  you check off the step "Buy stamps", estimate 20 min
       "How long did it take?" suggested: 20 min
       you enter 35 min -> the step is Done with 35 min time spent
```

Each check finishes one loop of the step, and the suggested time is the estimate of one loop. The step is Done after its last loop, and its time spent is the total of its loops. A step in a group takes one check for each of its loops in each round. Until its last loop, the step stays Ready, so it can still be renamed, given another estimate, moved, or deleted.

```text
Step "10 push-ups", estimate 2 min, x 3 loops
  check 1: suggested 2 min, you enter 3 min  -> Ready, 1 of 3 loops
  check 2: suggested 2 min, you accept it    -> Ready, 2 of 3 loops
  check 3: suggested 2 min, you accept it    -> Done, 7 min time spent

Group "Round", x 8 loops, with the step "Work"
  one check of "Work"  -> 1 of 8 loops
```

A skip never completes anything. What you skipped stays as it was.

```text
Clean kitchen
  [x] Dishes     done
  [x] Counters   done
  [ ] Floor      <- you skip it: Floor stays Ready
                    2 of 3 steps done -> the task stays open

next run         -> plays only Floor
  [x] Floor      done -> Clean kitchen is Done

Clean kitchen
  [ ] Dishes
  [ ] Counters
  [ ] Floor      <- you skip the task: every step stays Ready
                    no step done -> the task stays open
```

You can complete a task by hand. Run My Day then asks what happens to its open steps:

- "Complete task" leaves each open step as it is, with its finished loops, and records no time for it.
- "Complete all steps" makes each open step Done, with its current estimate as its time spent, the same as accepting the suggested answer for each step. A step that is already done keeps its time spent.

```text
Clean kitchen
  [x] Dishes     done, 12 min time spent
  [ ] Counters   estimate 5 min
  [ ] Floor      estimate 10 min
                 <- you complete the task by hand and choose "Complete all steps"
                    Counters done with 5 min, Floor done with 10 min
                    Dishes keeps 12 min -> task complete
```

With "Complete all steps", a step with loops left finishes each of them with its current estimate as that loop's time. The loops that are already finished keep their times.

```text
Workout
  Step "10 push-ups", estimate 2 min, x 3 loops, 1 loop finished in 3 min
  you complete the task by hand and choose "Complete all steps"
    -> loops 2 and 3 finish with 2 min each, and "10 push-ups" is Done with 7 min
  you undo it
    -> "10 push-ups" is Ready again, with 1 of 3 loops finished in 3 min
```

You can set a done step back to Ready by hand. The step then has no finished loops and no time spent, and the other steps keep their progress. The History keeps the step's earlier real time. When the task is Done, it opens again with the status it had before it completed. The steps of a Canceled or Archived task cannot be set. An open step of a Done task cannot be marked done. Change the status of the task first.

```text
Clean kitchen, Ready: Dishes, Floor
  you set Dishes to Done, 12 min     -> Dishes is Done, Clean kitchen stays Ready
  you set Clean kitchen to Done and choose "Complete task"
                                     -> Clean kitchen is Done, Floor stays Ready
  you set Dishes to Ready            -> Clean kitchen is Ready, Dishes has no time spent
```

A step marked done or set to Ready by hand, and a task completed by hand, can be undone. Undo brings back the statuses, the finished loops, and the times spent that the steps and the task had before. For a recurring task, undo also brings back the due date it had before the completion moved it.

A done step can be moved and deleted, inside and outside groups. The History keeps the time of a deleted step. Undoing the deletion brings the step back as Done with its time spent. A done step cannot be renamed, given another estimate, or given another loop count. To change it, set it back to Ready first, or duplicate the task and change the copy. A recurring task resets its steps to the Ready status when it completes, so its steps can be changed again after each completion.

```text
Clean kitchen
  [x] Dishes     done, 12 min  <- you rename it                 -> refused, Dishes stays as it was
                               <- you move it below Counters    -> saved, Dishes stays done
                               <- you delete it                 -> saved, the History keeps 12 min
                               <- you undo the deletion         -> Dishes is back, done with 12 min
  [ ] Counters                 <- you rename it "Wipe counters" -> saved
```

An Interrupted step can be changed like a Ready step, and it keeps its elapsed time. When its new estimate is at or under its elapsed time, it has no time left when it resumes. It then ends at once, or goes into overtime with wait for done on.

```text
Clean kitchen, whose block ended during Counters
  Counters, estimate 5 min, Interrupted with 1 min elapsed
  you change its estimate to 30 s   -> saved, Counters keeps 1 min elapsed
  next run, wait for done off       -> Counters ends at once, and Floor starts
  next run, wait for done on        -> Counters starts in overtime at +0:30
```

A Done task moves back when you change its status to any status other than Done, Canceled included. Every one of its steps goes back to the Ready status, with no finished loops and no time spent, so the task can complete again. The History keeps the steps' earlier real times. A step cannot be added to a Done task, because a Done task cannot be edited. Move it back first.

```text
Clean kitchen, Done
  [x] Dishes     done, 12 min time spent
  [x] Counters   done, 5 min time spent
  you add the step "Floor"         -> refused, the task is Done
  you change the status to Ready   -> Dishes and Counters are Ready, with no time spent
                                      the History still shows Dishes 12 min and Counters 5 min
  you add the step "Floor"         -> saved, Floor is Ready
```

A task keeps its completed steps when a run stops partway, and its next run starts at its first step with the Ready or Interrupted status. A step or a group with finished loops continues after them, as the Loops section describes. A partly done task counts only its Ready and Interrupted steps toward a block's room. When a recurring task completes, it first gets the Done status. Then it gets the Ready status. Its due date moves to the next due date, and its steps are reset to the Ready status with no finished loops.

```text
Clean kitchen (estimate 25 min)
  [x] Dishes     10 min
  [x] Counters    5 min
  [ ] Floor      10 min   <- next run starts here; counts 10 min toward block room
```

## Pause

You can pause at any time. While paused, all sound from Run My Day stops, except the end of a background step with "interrupt when done", which plays during the pause. Confirming done or skipping while paused ends the pause, and the next step starts at once. Starting something else also pauses what is running, and it then waits until you resume it, as blocks.md describes. Paused time does not count toward a step's elapsed time or toward a view's minutes limit.

```text
Dishes, estimate 10 min

0 ---- 4 min [paused 6 min] ---- resume at 4 min elapsed, 6 min left
```

A pause cuts off the announcement that is playing. When the run resumes, that announcement plays again from its beginning. The announcements that waited behind it play next, in the same order.

```text
Morning routine, whose first step is Shower

07:00:00  "Morning rou..."       you pause at 07:00:01
07:05:00  you resume          -> 1. "Morning routine"
                                 2. "Shower"
```

Confirming done or skipping while paused drops the announcement that the pause cut off, and those that waited behind it. Only the announcements that fall due at that moment play.

A pause can have a length, any positive length in seconds, minutes, or hours. No length is suggested, so the length is empty until you enter one. During a timed pause, the run shows the time until it resumes, and counts it down. A timed pause ends when its length runs out, and the run resumes. You can pause again during a pause, with another length. The new length counts from that moment and replaces the old pause.

```text
Dishes, estimate 10 min
07:00  Dishes starts
07:04  you pause for 10 minutes  -> would resume at 07:14
07:06  you pause for 20 minutes  -> resumes at 07:26 instead, with 6 min left
```

During a pause, the screen follows the "Keep screen awake" setting of the run. With it on, the screen stays on. With it off, the screen may turn off.

An appointment pauses whatever is running with the same kind of pause. The pause lasts until you resume, even after the appointment ends.

```text
Dishes running, 4 min elapsed
09:30  Dentist starts  -> paused; all sound stops; elapsed stays 4 min
09:45  Dentist ends    -> still paused until you resume
```

Run My Day has a sound mode: normal, vibrate, or silent. The sound mode applies last and always wins over every other sound setting.

| Sound mode | What plays                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------ |
| Normal     | everything, with music ducking or pausing during announcements                             |
| Vibrate    | no sounds, speech, or music; one vibration and a silent notification for each announcement |
| Silent     | nothing                                                                                    |

A change of sound mode takes effect at once. Switching to vibrate stops the music. Switching to normal announces the current step at once and restarts the music: from the beginning, or from its saved position for a routine set to resume.

When an appointment starts, the sound mode switches to vibrate, because spoken text can contain private information. When the appointment ends, the sound mode switches back to what it was before. The paused run speaks nothing until you resume.

When an appointment ends and you have not resumed, a return reminder repeats on an interval until you resume or pause again. The interval is a setting in your app settings, 10 minutes by default. The return reminder plays a sound and never speaks. It follows the sound mode, so in vibrate mode it vibrates, and in silent mode it plays nothing.

```text
Dentist 10:00-10:15, Housework block paused
10:00  vibrate mode on; no spoken announcements
10:15  Dentist ends -> the sound mode is normal again; Housework stays paused
10:25  return reminder: a sound, no speech
10:35  the same return reminder again
10:38  you pause for 10 more minutes -> the return reminder stops
10:48  the pause runs out -> spoken announcements return, Housework resumes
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

## Undo

Undo reverses your latest done or skip of a step, with no time limit. Only the latest one can be undone. The undone step's countdown continues as if the done never happened. The step that started after it goes back to the Ready status, and its start is removed. Undo after the block ended starts nothing: the undone step gets the Interrupted status.

```text
09:00  Dishes starts
09:06  you confirm done by mistake   -> Counters starts
09:07  undo                          -> Dishes is current again, 7 min elapsed
                                        Counters back to Ready, its start removed
```

## Background steps

A background step is a step with the "runs in the background" setting on, such as "Dry, 90 min" between "Load dryer" and "Fold". The setting is off for a new step. A background step differs from a normal step in these ways:

|                        | Normal step                         | Background step                                  |
| ---------------------- | ----------------------------------- | ------------------------------------------------ |
| Runs in                | the foreground, as the current step | the background, while the block runs other work  |
| Needs you              | yes                                 | no                                               |
| Ends                   | done, time runs out, or skip        | done, time runs out, or skip                     |
| Pause and appointments | its timer stops                     | its timer keeps running                          |
| After it ends          | the next step starts at once        | the next step returns when the current step ends |

When a background step starts, its task goes to the background, and Run My Day runs the block's other work in the foreground. When the background step's time runs out, the task returns into whatever is running when its current step ends, even when the task's own run is paused. The returning task does not cut the current step short. The task's resuming announcement plays, and its next step becomes the current step. A background step that ends during a pause returns its task when you resume. A background step has no wait for done, because it needs nothing from you.

You can mark a background step done before its time runs out. It ends at once. Its real time is how long it ran, also when you added time to it. When its time has already run out, marking it done or skipping it changes nothing.

You can also skip a background step. It ends at once and stays not done, as with any skipped step. When the background step loops, marking it done or skipping it ends only the current loop, and the next loop starts at once.

After you mark a background step done or skip it, its task returns as it does when the time runs out. A paused run stays paused.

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
09:52  "Wipe counters" ends -> "Resuming Laundry", "Load dryer"
       Load dryer becomes the current step
09:57  Load dryer done -> Dry starts, dryer done at 11:27
10:10  you pause
10:30  you resume
11:27  Dry ends on time -> Fold is ready
```

```text
Housework routine: Laundry task, Vacuum task
09:05  Wash starts, ends 09:50; Vacuum starts
09:40  the machine is done early, and you mark Wash done -> Wash is Done, real time 35 min
09:45  Vacuum ends -> "Resuming Laundry", "Load dryer"
```

```text
Housework routine: Laundry task, Vacuum task
09:05  Wash starts, ends 09:50; Vacuum starts
09:10  you skip Wash -> Wash ends, and stays not done
09:45  Vacuum ends -> "Resuming Laundry", "Load dryer"
       Laundry stays open, and its next run plays Wash
```

A task can end with a background step. The task is done when you mark the step done or its time runs out, and nothing returns.

```text
Dishwasher task
  Load it   step, 10 min
  Run it    background step, 90 min

19:00  Load it starts
19:10  Load it done -> Run it starts, and the run goes on with its next task
20:40  Run it ends -> Dishwasher is Done, and nothing returns
```

A background step can loop, and it can be in a group. Its loops run one after another in the background, and then the task returns.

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

A task in the background returns when the current step of whatever is running ends, even after its block has ended, and even while its own run is paused: in free time, in another block, or in an on-demand run.

```text
Housework block 09:00-10:00
09:57  Dry starts, ends 11:27
10:00  block ends; Laundry stays in the background
11:27  Dry ends during the Work block -> when the current step ends,
       "Resuming Laundry", and Fold runs
```

```text
Housework block 09:00-11:00: Laundry task, Tidy view
09:05  Wash starts, ends 09:50
09:30  you start the Stretch routine yourself -> Housework pauses
09:50  Wash ends while "Hamstrings" runs in Stretch
09:52  "Hamstrings" ends -> "Resuming Laundry", "Load dryer"
09:57  Load dryer done -> Dry starts; Stretch continues with its next step
```

Stopping a run yourself stops only what is running now. A background step goes on, and its task returns later.

A run that starts leaves a task in the background alone, and plays its other tasks. The task returns when its background step ends.

```text
Housework routine: Laundry task, Vacuum task, Dust task
09:05  Wash starts, ends 09:50; Vacuum starts
09:10  you stop Housework -> Wash goes on
09:30  you start Housework again -> Vacuum starts; Laundry stays in the background
09:50  Wash ends -> when the current step ends, "Resuming Laundry", and Load dryer runs
```

An on-demand run that has nothing left but a background step stays open and waits. The next step starts at once when the background step ends. The time when the run ends counts this wait. When the task finishes in another run, the waiting run is complete.

While the run waits, you can mark the background step done, skip it, add time to it, or skip its whole task. You cannot pause the run, because the timer of a background step keeps running.

```text
Housework routine, on demand: Laundry task, Vacuum task
09:05  Wash starts, ends 09:50; Vacuum starts
09:30  Vacuum done -> Housework waits for Wash, 20 min left
09:50  Wash ends -> Load dryer starts at once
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

You can also send the current task to the background for any length you choose. Run My Day inserts a temporary background step of that length before the current step, and the task goes to the background. When the background step ends, the current step returns with its elapsed time, and the temporary background step is deleted. Sending a task to the background is not a skip.

```text
"Call dentist" task:  Call
you send the task to the background for 30 min  ->  [background step 30 min, temporary]  Call
30 min later                 ->  Call returns when the current step ends; the temporary background step is deleted
```

## Interruptions

Each step has an elapsed time. A block end, a view's limit of minutes, an appointment, or a background step with "interrupt when done" can interrupt a running step. An interrupted step resumes later with its elapsed time. To determine whether a step could be completed within the remaining time, Run My Day uses the step's estimate minus its elapsed time, not its full estimate. A loop's real time, which learned estimates use, is its total elapsed time across interruptions, excluding paused time.

```text
Write report, step "Draft" (estimate 30 min)

Mon  Work block ends at 12 min   -> Draft stops, 12 min elapsed, 18 min left
Tue  Work block starts           -> Draft resumes at 12 min
     done at 31 min total        -> real time for learning: 31 min
```

Pausing keeps your place, and stopping does not. When you stop a run yourself, the step you were on goes back to the Ready status with no elapsed time, so it starts over with its full estimate. Steps that were already done stay done, and loops that were already finished stay finished. The next run of the routine then plays its entries by the rules in routines.md.

A timed pause can run out while the app asks you to confirm a stop. The run then resumes, and the question stays open until you answer it. Confirming still stops the run.

```text
Morning routine: Shower, Pack gym bag, Vitamins, each 5 min, repeating daily
07:05  Shower done -> next due tomorrow
07:08  you pause during Pack gym bag, 3 min elapsed
07:10  you resume -> Pack gym bag continues with 2 min left
07:11  you stop   -> Pack gym bag is Ready again, with no elapsed time
07:20  you start Morning routine -> Pack gym bag, 5 min, then Vitamins
```

## Groups

A task or a session can put consecutive steps into a group. Groups go two levels deep: a group contains steps, or groups that contain only steps. A group inside a group cannot contain another group. A group can loop a set number of times. Each loop runs every item of the group in order, with their own loops. A group's estimate is the sum of its items' estimates times its loop count.

```text
Push-up workout task
  Group "Set"              x 3 loops
    Group "Rep"            x 10 loops
      Step "Down"  2 s
      Step "Up"    2 s
    Step "Rest"  60 s

runs: 10 x (Down, Up), then Rest, three times; Rest also runs after the third set
estimate: ((2 s + 2 s) x 10 + 60 s) x 3 = 5 min
the task completes once, when the third Rest ends

put a group inside Group "Rep"   -> refused, Group "Rep" is already inside Group "Set"
```

A group is only a container, so it has no status of its own. A group has a name, which must contain text, and two groups can have the same name. A done step inside a group never stops you from renaming, looping, moving, ungrouping, or deleting the group.

A step can move into a group and out of it. A group that loses its last step stays in its place, empty, with its name and its loops. A run skips an empty group. A task still needs at least one step.

```text
Tabata
  Group "Round"  x 8 loops: Work
  Set break

you move "Work" below "Set break" -> "Round" stays above "Set break", empty, with x 8 loops
a run of Tabata                   -> plays Set break, then Work
you delete "Set break" and "Work" -> refused, a task needs at least one step
```

Ungrouping removes the group and keeps its steps and its inner groups in place. Deleting a group deletes everything inside it.

A copied group pastes as a new group with the same name, loops, and steps. The copied group stays as it was.

```text
Tabata
  Group "Round"  x 8 loops: Work, Rest     <- round 3 of 8
  Set break

copy "Round", paste at the end
  -> Group "Round" (new)  x 8 loops: Work (new), Rest (new), with no finished rounds
     the first "Round" stays in round 3 of 8
```

## Loops

A step can loop a set number of times, such as 3 sets of 10 push-ups. A loop count is a whole number from 1 to 999, where 1 means no loop. A step's estimate covers one loop. A looped step counts as its estimate multiplied by its loop count. Only steps and groups loop.

```text
Step "10 push-ups", estimate 2 min, x 3 loops -> counts as 6 min
Step "10 push-ups", x 999 loops                -> accepted
Step "10 push-ups", x 1000 loops               -> refused
Step "10 push-ups", x 0 loops                  -> refused
```

Every task's and every group's estimate is at most 24 hours. The estimate counts every loop of every step and group inside it. A save that would make an estimate longer than 24 hours is refused.

```text
Road trip task
  Step "Drive"  20 h
  Step "Rest"   30 min   x 8 loops   -> estimate 24 h, saved

Step "Rest" changed to x 9 loops     -> estimate 24 h 30 min, refused
```

Done, Skip, and Extend act on the current loop of the current step only. Done or Skip ends that loop, and the next loop or the next step starts. Only Done finishes the loop. A skipped loop stays unfinished, so the step stays open with that many loops left. Extend adds time to that loop only. No action ends a whole loop of a group at once: you skip each remaining step of it.

```text
Push-up workout task
  Group "Set"              x 3 loops
    Group "Rep"            x 10 loops
      Step "Down"  2 s
      Step "Up"    2 s
    Step "Rest"  60 s

set 2, rep 4, "Down":  Skip -> "Up" of rep 4 starts; one loop of "Down" is left for the next run
set 2, rep 10, "Up":   Done -> "Rest" of set 2 starts

Plank task
  Step "Plank", 1 min      x 3 loops
loop 1: Extend 30 s -> loop 1 is 1 min 30 s; loops 2 and 3 stay 1 min
```

Each finished loop is kept as soon as it ends. After a stop, the next run continues at the round and the loop it was on, and only the step you were on starts over.

```text
Tabata
  Group "Round"  x 8 loops
    Work  20 s
    Rest  10 s

round 3, "Rest", 4 s in: you stop the run
next run: "Rest" of round 3 starts with its full 10 s, then "Work" of round 4
```

You can set any loop count on a group or a step that has finished loops. The next run plays only the loops that are left. When no loops are left, the step is Done at once when the next run starts. A change of the loop count never completes a task by itself.

```text
Tabata, stopped in round 3 during "Rest"
  "Round" changed to x 5 loops -> the next run ends after round 5
  "Round" changed to x 3 loops -> the next run plays "Rest" of round 3 and ends
  "Round" changed to x 2 loops -> the task stays open; the next run completes "Work" and "Rest" at once
```

A step that joins a group with finished rounds joins at the round the group is in. A step that leaves its group, by a move or by ungrouping, loses its finished loops.

```text
Tabata, stopped in round 3 during "Rest"
  you add "Shake out" to "Round" -> "Shake out" plays from round 3 on
  you ungroup "Round"            -> the next run plays Work once, then Rest once
```

A group that moves into or out of another group keeps its own finished rounds. It joins the outer group at the round that group is in. When it leaves the outer group, by a move or by ungrouping, only the finished rounds of the outer group are lost.

```text
Tabata
  Group "Set"      x 3 loops   <- set 2 of 3
    Group "Round"  x 8 loops   <- round 3 of 8
      Work
      Rest
    Set break

you move "Round" out of "Set"      -> the next run plays "Round" from round 3 of 8, once through
you move "Round" back into "Set"   -> the next run plays it from set 2, round 3
```

A change of the loop count of one group leaves the finished rounds of the other group as they are.

```text
Push-up workout task, stopped in set 2, rep 4, during "Down"
  "Rep" changed to x 5 loops -> the next run continues at set 2, rep 4 of 5
  "Rep" changed to x 2 loops -> the next run continues at "Rest" of set 2
  "Set" changed to x 2 loops -> the next run ends after set 2
```

A step that you start alone plays one round of the group it is in. For a step in an inner group, that is one round of the inner group.

```text
Push-up workout task, not started
  you start "Down" alone -> "Down" plays once; 29 of its 30 loops are left
```

## Split a step

You can split a step into several shorter steps. You choose how many new steps there are, and the name and the length of each one. There are at least 2, and each one is at least 1 second long. A step that is Done cannot be split, and neither can a step of a Done, Canceled, or Archived task.

At first, each new step has the name of the old step and a number. The view that is chosen on the Tasks page can have a limit in minutes. There are then as few new steps as possible, with none of them longer than that limit. Without such a limit, there are 2.

The new steps are about equally long. Their lengths are whole minutes when the old step has at least 1 minute for each of them. The first steps get the minutes that are left over, and the last step gets the seconds that are left over. When you change the number of steps, the lengths are equal again, and the names that you typed stay.

```text
Step "Run the cleaner", estimate 15 min

limit 10 min           -> "Run the cleaner 1" 8 min, "Run the cleaner 2" 7 min
no limit in minutes    -> "Run the cleaner 1" 8 min, "Run the cleaner 2" 7 min
you choose 3 steps     -> 5 min, 5 min, 5 min

Step "Steep tea", estimate 15 min 30 s, limit 8 min   -> 8 min, 7 min 30 s
Step "Plank", estimate 90 s, no limit                 -> 45 s, 45 s
Step "Drive", estimate 25 min, limit 10 min           -> 9 min, 8 min, 8 min
```

The first new step is the old step with a new name and a new length. The other new steps are below it, in the same group. Each one has every setting of the old step: its loops, its wait for done setting, its background setting, its sounds, and its music.

What you already did is kept. An Interrupted step's elapsed time and its time spent stay with the first new step. The finished loops of the old step count for each new step.

```text
Step "Run the cleaner", estimate 30 min, Interrupted with 12 min elapsed
  you split it into 15 min and 15 min
  -> "Run the cleaner 1" has 3 min left, "Run the cleaner 2" has 15 min left

Step "Push-ups", estimate 2 min, x 3 loops, 1 loop finished
  you split it into 1 min and 1 min
  -> "Push-ups 1" has 2 of its 3 loops left, and so does "Push-ups 2"
  -> the next run plays "Push-ups 1" twice, then "Push-ups 2" twice
```

A run that is already going keeps the old step. The new steps play from the next run. Undo brings the old step back.

## Learned estimates

A step has a learned estimate setting. With it on, a step's estimate is a trimmed average of the real times of its latest 5 completed loops: Run My Day drops the highest and the lowest time and averages the rest. Learning starts once a step has at least 3 completed loops. A task's or session's estimate stays the sum of its steps' estimates.

| Completed loops | Real times (min) | Kept      | Estimate |
| --------------- | ---------------- | --------- | -------- |
| 3               | 8, 10, 40        | 10        | 10       |
| 4               | 8, 10, 12, 40    | 10, 12    | 11       |
| 5               | 8, 9, 10, 12, 40 | 9, 10, 12 | 10.3     |
