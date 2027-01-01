# Routine

A routine is an ordered list of entries that repeats. Each entry is a task, a progression, a task view, or another routine. A routine has no steps of its own. A routine inside a routine works as a section, such as a morning cleaning routine inside the morning routine. A routine can belong to many blocks and many routines. A routine can never contain itself, directly or through other routines, and saving one that would is refused.

A routine can include routines, but an included routine cannot include another routine. Saving a routine that would break this is refused, including a save to a routine that holds it.

```text
Morning routine > Cleaning routine                     -> saved
put Kitchen routine inside Cleaning routine            -> refused, Cleaning routine is included in Morning routine
put Morning routine inside Day routine                 -> refused, Morning routine includes Cleaning routine
```

A routine entry never loops. To repeat work, you loop a step or a group inside a task, as steps.md describes. A whole workout fits in one task, and the task completes once.

```text
Workout routine
  Push-up workout task
    Group "Set"  x 3 loops
      Group "Rep"  x 10 loops
        Step "Down"  2 s
        Step "Up"    2 s
      Step "Rest"  60 s

run: 10 x (Down, Up), then Rest, three times -> Push-up workout completes once
loop the Push-up workout entry 3 times       -> not possible, a routine entry has no loop count
```

```text
Morning routine contains Cleaning routine
put Morning routine inside Cleaning routine            -> refused, Cleaning routine would contain itself
```

A routine's estimate is the sum of its entries' estimates. The estimate counts every routine inside the routine and every loop inside its tasks. It counts every entry, whether or not the entry plays on a given day. For a task view, it counts the matching tasks that are not Done or Canceled. For a task view with a limit, it counts only the tasks that a run can play now, up to the limit. A view with a limit of minutes never counts more than those minutes. A routine can be as long as you want.

```text
Evening routine
  Dishes task        Step "Wash"  20 min  x 3 loops   -> 1 h
  Reading routine
    Read task        Step "Read"  22 h                -> 22 h
Evening routine: 23 h                                 -> saved

add Journal task, Step "Write" 2 h, to Reading routine
Evening routine: 25 h                                 -> saved
```

A task view in a routine fills one place in it, and its tasks play there. A run plays each task of the view that can run that day, in the order of the view's sort. When no task of the view can run, the run passes over the view, with no announcement. The same view can be in more than one place, and in more than one routine. A view is not a routine, so an included routine can have one.

```text
Cleaning view: tasks tagged "cleaning"
  Vacuum      10 min   repeats Mon
  Dust        10 min   repeats Tue
  Mop         10 min   repeats Wed
Morning routine: Make bed, Cleaning view, Shower

Mon  run: Make bed, Vacuum, Shower
Tue  run: Make bed, Dust, Shower
Thu  run: Make bed, Shower
```

A view leaves out a task that you already did or skipped earlier in the same run. The task stays out until the next run.

```text
Evening routine: Wipe counters, Kitchen view (matches Wipe counters and Load dishwasher)

you do Wipe counters     -> run: Wipe counters, Load dishwasher
you skip Wipe counters   -> Kitchen view plays only Load dishwasher; Wipe counters stays due
```

A task that starts to match a view during a run joins it, until the run starts something after the view. It takes the place that the view's sort gives it, and it never interrupts the current step. A task that stops matching before the run reaches it is passed over. The view's filter, sort, and limit stay as they were when the run started.

```text
Morning routine: Make bed, Errands view (sorted by title), Shower
Errands view: Buy milk, Post letter

07:00  Make bed starts
07:03  you add "Call bank" and "Pick up suit" to the view -> Make bed keeps running
07:05  Buy milk, Call bank, Pick up suit, and Post letter play, in this order
07:20  Shower starts
07:21  you add "Return book" to the view                  -> it plays in the next run
```

A limit of the view also counts in a routine, as tasks.md describes. When the limit is reached, the run goes on to the next entry.

When a step is longer than the limit of its view, the routine says so at the view, such as "1 step won't fit". The step still plays, and the view stops it when its time is up, as blocks.md describes. A message then names the step, the time that you spent on it, and the time that it has left. It stays until you close it or the next step ends. The last page of the run lists each step that a view stopped, under "Not finished". A step that you finished at another place of the run is not in that list.

```text
Morning routine: Kitchen care view (limit 10 min), Shower
Kitchen care view: Run the cleaner 15 min, Water herbs 5 min

the row of the view   -> "1 step won't fit", 10 min
07:00  Run the cleaner starts  -> "Kitchen care ends in 10 min, this needs 15 min"
07:10  the view's time is up   -> Shower starts; message: Stopped "Run the cleaner" after 10 min, 5 min left
07:20  the run is over         -> Not finished: Run the cleaner, 5 min left
```

When you delete a view, it leaves every routine that has it. The app names those routines before you delete the view.

```text
Morning routine: Make bed, Cleaning view, Shower
delete Cleaning view   -> the app names Morning routine first
Morning routine: Make bed, Shower
Vacuum, Dust, and Mop are still tasks
```

Nothing about a task or a routine is ever deleted. Archiving a task keeps its entries in every routine, and a run passes over them while it is archived. Restoring the task makes its entries play again, in the same places.

```text
Morning routine: Shower, Pack gym bag, Vitamins
Evening routine: Shower, Read
archive the task Shower
Morning routine: Shower, Pack gym bag, Vitamins
Morning run: Pack gym bag, then Vitamins
Evening run: Read
restore the task Shower
Morning run: Shower, Pack gym bag, then Vitamins
```

A routine can be archived and restored. An archive can be undone right away by restoring the routine. An archived routine cannot be edited until it is restored, the same as an archived task. An archived routine stays in every routine that contains it, and a run passes over it while it is archived. Its own entries stay as tasks and routines of their own.

```text
Cleaning routine: Wipe counter
Morning routine: Shower, Cleaning routine, Vitamins
archive the routine Cleaning routine
Morning routine: Shower, Cleaning routine, Vitamins
Morning run: Shower, then Vitamins
Wipe counter is still a task
restore the routine Cleaning routine
Morning run: Shower, Wipe counter, then Vitamins
```

A routine takes no limit. Each run of a routine in a block's list runs the routine from its start to its end.

A routine run is complete when its last entry ends, and incomplete when the run stops before then, such as at a block end.

```text
Morning routine: Shower, Pack gym bag, Vitamins
07:30  block ends during Pack gym bag
       Shower done, Pack gym bag interrupted (3 of 5 min), Vitamins not reached
       Morning routine run: incomplete
```

A routine's last run is the day its latest run started. A run that you stopped partway counts. The day follows your day start and time zone. The last run is computed from the activity log.

```text
day start 04:00
Dec 16 07:00  Morning routine starts, and completes      -> last run: Dec 16
Dec 18 01:30  Morning routine starts, and you stop it    -> last run: Dec 17, because Dec 18 starts at 04:00
Dec 18 09:00  Morning routine shows "yesterday"
Evening routine never started                            -> Evening routine shows "Not run yet"
```

A routine that plays inside another routine has a run of its own, inside the outer run. It starts when the outer run reaches its first step, and it is complete when its last entry ends. When the outer run stops before then, both runs are incomplete. A routine that the outer run does not reach, or that has nothing to play, has no run.

```text
Morning routine: Make bed, Cleaning routine, Shower
Cleaning routine: Wipe counter, Sweep floor

08:00  Morning routine starts
08:05  Make bed done, Wipe counter starts -> Cleaning routine's run starts; its last run is today
08:15  Sweep floor done, Shower starts    -> Cleaning routine's run is complete
08:25  Shower done                        -> Morning routine's run is complete

stop during Make bed      -> Cleaning routine has no run
stop during Wipe counter  -> both runs are incomplete; Cleaning routine's last run is today
```

A task of the inner routine that is in the background keeps the inner run open. The inner run is complete when that task ends.

```text
Morning routine: Housework, Shower, Breakfast
Housework: Laundry (Load washer 5 min, Wash 30 min in the background, Load dryer 5 min), Vacuum

08:00  Load washer starts                  -> Housework's run starts
08:05  Wash goes to the background, Vacuum starts
08:15  Vacuum done, Shower starts          -> Housework's run stays open
08:45  Shower done, Load dryer starts
08:50  Load dryer done, Breakfast starts   -> Housework's run is complete
```

A task not reached before a routine run stopped stays due. It plays at the routine's next run.

An entry plays only under these conditions:

| Entry                                       | Plays when                                             |
| ------------------------------------------- | ------------------------------------------------------ |
| Task with extra completions on              | every time, whether or not it is due                   |
| Task with a due date, one-time or recurring | its due date is today or earlier                       |
| Task without a due date                     | every time, until you complete it                      |
| Progression                                 | the active level's rotation has a session due          |
| Task view                                   | every time. Each of its tasks follows this table       |
| Routine                                     | every time. Each of its own entries follows this table |

```text
Morning routine, runs daily
  Water plants   repeats Mon, Wed, Fri
  Pay rent       one-time, due Dec 1

Mon  Water plants plays; you complete it -> next due Wed
Tue  Water plants does not play
Wed  Water plants plays
Dec 1  Pay rent plays, and keeps playing until you complete it
```

You can add several tasks, routines, and task views to a routine in a row. You type a name and press Enter. The app adds the item to the end of the routine, and the list to choose from stays open with an empty field. When you press an item in that list, the app adds it and closes the list. Each item that you add is one change, so each Undo takes back one item.

A task you create as you add it to a routine repeats daily, due today. It plays at the routine's next run, and it comes back each day after you complete it. You can still change or remove its due date and repeat.

```text
Dec 16  add the new task "Stretch" to Morning routine
        Stretch: due Dec 16, repeats daily
Dec 16  Stretch plays; you complete it -> next due Dec 17
Dec 17  Stretch plays again
```

Undoing the add of a task you created as you added it takes its entry out of the routine and archives the task. Redoing the add restores the task to the status it had and puts its entry back in the same place. Nothing is deleted.

```text
add the new task "Stretch" to Morning routine   -> Stretch: Ready; Morning routine: Shower, Stretch
undo                                            -> Stretch: Archived; Morning routine: Shower
redo                                            -> Stretch: Ready; Morning routine: Shower, Stretch
```

A task entry that cannot run is passed over, with no announcement. A task cannot run when its status is Canceled or Archived, is complete, or has an unlock condition that is not met.

```text
Morning routine: Shower, Fix bike, Vitamins
Fix bike has the unlock condition "Buy tube" complete, which is not met
run: Shower, then Vitamins, with nothing said about Fix bike
```

The plan view and a block's overbooked check count only the entries that play that day. The routine's estimate still counts every entry.

```text
Weekday cleaning routine
  Vacuum      10 min   repeats Mon
  Dust        10 min   repeats Tue
  Mop         10 min   repeats Wed
  Bathroom    10 min   repeats Thu
  Windows     10 min   repeats Fri

estimate:                    50 min
Monday in the plan view:     10 min, Vacuum only
Monday's overbooked check:   10 min
```

A routine has zero or more playlists as its background music. With two or more playlists, a mode sets how they play on each run:

- **Random:** one of the playlists, picked at random.
- **Rotation:** one picked at random among the playlists this routine has played the fewest times.
- **Mixed:** every track of every playlist, shuffled in a new order.

Random and Rotation play the picked playlist in its own order.

Each step and each routine always has a music setting:

| Setting                   | What you hear                        | On a step | On a routine |
| ------------------------- | ------------------------------------ | --------- | ------------ |
| "What is already playing" | the music from before, without a gap | yes       | yes          |
| "No music"                | silence                              | yes       | yes          |
| a playlist                | that playlist                        | yes       | yes          |
| one track                 | that track                           | yes       | no           |

A new step and a new routine are set to "What is already playing". The step that runs now decides what you hear.

- **A step with its own music:** its music plays from the beginning when the step starts. It goes on through the next steps of the task that are set to "What is already playing", until the task ends. A later step with other music, or with "No music", replaces it.
- **Loops and rounds:** each loop starts the step again, and so does each round of its group. A step with its own music plays it from the beginning each time. A step that is set to "What is already playing" keeps the music on without a gap.
- **The end of a task or an inner routine:** the music from before the task or the inner routine goes on from where it stopped.
- **A background step:** its own music goes on while you do the next steps that are set to "What is already playing". A step with its own music plays its own. When the next step of the task also runs in the background and has its own music, you hear that music from then on.
- **A task that comes back from the background:** its next step follows the same rules. When it is set to "What is already playing", you still hear the music of the routine that you do now.
- **Your own music:** a routine with a playlist or with "No music" stops the music that you started yourself. After the routine, your own music goes on from where it stopped. When it was paused before the routine, it stays paused. A routine that is set to "What is already playing" leaves your own music on.
- **The last track:** next on the last track does the same as the end of the playlist. With repeat, the first track plays again.
- **Pausing the music:** when you pause the music in the music bar, it stays paused in the next steps, until you press play. When the routine ends, the pause of its music ends too, and your own music goes on. When you paused your own music, it stays paused.

```text
Morning routine, music "Calm"
  Task "Focus time"
    Step "Read",  music "Focus"                   -> Focus, from the beginning
    Step "Write", music "What is already playing" -> Focus goes on
  Task "Make bed"
    Step "Make bed"                               -> Calm, from where it stopped
```

```text
Workout routine, music "Calm", Step "Plank" x 3 loops
"Plank", music "Rock"                    -> each loop starts Rock from the beginning
"Plank", music "What is already playing" -> Calm goes on through all loops
```

```text
Housework, music "Calm"
  Task "Laundry"
    Step "Wash", in the background, music "Rock"
    Step "Dry",  in the background, music "Focus"
  Task "Vacuum", step "Vacuum", music "What is already playing"
"Wash" runs while you vacuum -> Rock
"Dry" starts by itself       -> Focus, from the beginning
```

```text
Your own music plays, and you start "Morning routine", music "Calm"
the routine starts -> your own music stops, and Calm plays
the routine ends   -> your own music goes on from where it stopped
```

While the app speaks, the music gets lower or pauses. Every routine sets this, also one that is set to "What is already playing" or "No music". The sounds of a step count as speaking too.

- **Lower the music:** the music fades down just before the app speaks, and plays on at a part of its volume, 40% at first. It fades up again after that. At 0% you hear no music, but the track plays on. At 100% the music does not change.
- **Pause the music:** the music fades out just before the app speaks. After that, it goes on from where it stopped, and fades in.
- **Rewind after announcements:** after each announcement, the music rewinds by the time that the app spoke. This works with both choices. The track never rewinds past its beginning, so the track before it never plays again. When you pause the run while the app speaks, the app says the words again after you resume. The music then rewinds by both parts of the speech together.
- **Which routine counts:** an announcement of a step uses the settings of the routine that holds the step. The start and the end of a routine use the settings of that routine. Every other announcement, such as the warning before the end of a block, uses the settings of the routine of the current step. So does a step in the background after you stopped its routine. A task that comes back from the background while you do another routine uses the settings of that other routine. Without a routine, the music goes down to 40% and does not rewind.
- **Two announcements in a row:** the app waits half a second between them. In that time, the music comes back. When the second one pauses the music, the music pauses as soon as the first one ends, and the music controls stay gray.
- **The music controls:** while the app speaks, you cannot play, pause, skip, or move the music in the app. With "Pause the music", the music bar looks as if you paused the music.
- **A change during a run:** a run keeps the settings that it started with. A change counts from the next run.

When a new step changes the music, the music from before fades out to silence before the announcement starts. With "Lower the music", the new music starts together with the announcement, and fades in to the lower level. When the announcement ends, it fades up to its volume. With "Pause the music", the new music starts when the announcement ends. The music that comes back after a task or an inner routine does the same. It never rewinds past the place where it came back. Your own music gets lower or pauses too while a routine runs. Only the opening announcement of a routine plays before the music of that routine starts, as "Start" below describes.

The music fades down, or out, within the last 0.1 seconds before the announcement. It fades up, or in, in half a second. When the time of a step runs out, the app knows the end in advance, so the fade starts before it, and the announcement plays on time. When you press "Done" or skip a step while music plays, the fade starts at once, and the announcement plays within 0.1 seconds. A song that follows the end of another song in the same playlist starts at its volume, without a fade-in.

```text
Step "Stretch", music "Rock", 60%, then step "Brush teeth", music "What is already playing", in a routine with "Calm", 60%
the time of "Stretch" runs out at 5:00.0
4:59.9  "Stretch" has 0.1 seconds left -> Rock fades out
5:00.0  the app says "Brush teeth"     -> Rock is silent, and Calm goes on from where it stopped and fades in to 24%
5:00.8  the app is done                -> Calm fades up to 60%
```

```text
Workout routine, music "Rock", during announcements: pause the music
"Rock" is at 1:20.0, and the app speaks for 2.5 seconds
no rewind   -> Rock goes on from 1:20.0
with rewind -> Rock goes on from 1:17.5
```

```text
Workout routine, music "Rock", during announcements: lower the music to 40%
"Rock" is at 1:20.0, and the app speaks for 2.5 seconds
no rewind   -> Rock plays at 40% of its volume, and goes on at its full volume from 1:22.5
with rewind -> Rock plays at 40% of its volume, and goes on at its full volume from 1:20.0
```

```text
Morning routine, music "Calm", during announcements: pause the music
  Step "Make bed"                                                     -> Calm pauses
  Cleaning, music "What is already playing", during announcements: lower the music
    Step "Sweep floor"                                                -> Calm gets lower
    the app says "Cleaning complete"                                  -> Calm gets lower
  the app is done with "Cleaning complete"                            -> Calm pauses at once
  Step "Shower"                                                       -> Calm stays paused until the app is done
```

Each routine has these music settings:

| Setting                    | Choices                        | Default            |
| -------------------------- | ------------------------------ | ------------------ |
| Volume                     | a percentage                   | 60%                |
| Start                      | from the beginning, or resume  | from the beginning |
| Resume back-up             | a length                       | 10 s               |
| Music before announcements | a length                       | 0 s                |
| Fade-in                    | off, or a length               | off                |
| At the playlist's end      | repeat, or go silent           | repeat             |
| Shuffle                    | on or off                      | off                |
| During your own pause      | keep playing, or pause         | pause              |
| Stop task                  | none, or a task in the routine | none               |
| During announcements       | lower the music, or pause it   | lower the music    |
| Lower it to                | 0% to 100% of the volume       | 40%                |
| Rewind after announcements | on or off                      | off                |

- **Start:** the music starts when the routine's opening announcement ends. With "music before announcements" set, the music starts that long before the opening announcement. With a fade-in, the music rises evenly from silence to its volume over the fade length, and the first step's announcement plays when the fade ends. With both set, the opening announcement plays at the later of the two ends.
- **Resume:** the stopped position is kept per playlist, so every routine that resumes a playlist continues from the same place. Every stop of a resuming routine saves the position: a block end, the routine's completion, its stop task, a pause, and a sound mode that turns music off. Resuming starts the back-up length before the saved position. A routine set to start from the beginning neither reads nor saves the position. Music never rewinds except by the resume back-up and by "Rewind after announcements".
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
      Step "10 push-ups"             -> Rock
      Step "Rest", music: "No music" -> silence
  Shower task
    Step "Shower"                    -> Calm, resumed where it stopped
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
