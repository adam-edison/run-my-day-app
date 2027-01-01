# Activity log

The activity log records each event with its time, the item it is about, and the old and new values of each field that changed. It records these events:

- Steps: each add and delete, each edit of a step's title, estimate, loop count, wait for done setting, runs in the background setting, step start announcement setting, list of sounds and vibrations at its start, or music, each step run with its estimate at the time it ran, its real time, the time it was paused, the time added to it, its place in the run, whether it ended Done, Skipped, or Interrupted, and why it was interrupted, every step status change, each loop end with its real time, each extend with the time added, each pause and resume, each send to the background and return with its length, and each metric the step records.
- Step groups: each add and delete, and each edit of a group's name or loop count.
- Tasks: every task status change, archives and restores included, each add, each extra completion with the due date that it left unchanged, each missed step, each due date move, each edit of a task field such as its title, each move of its steps into a new order, and each unscheduling with its reason, such as Overbooked.
- Categories and tags: each add, each rename, and each delete. A delete is one event, not one for each task that had it.
- Blocks and routines: each archive and restore of a routine, each block start, end, and restart within one event, each interruption by an appointment or a block end, and each routine run start and its end as complete or incomplete. The run of a routine inside another routine or inside a block is recorded with its own start and end. Both name the outer run, which is the run of the block when a block plays the routine.
- Runs that you start by hand: the start of the run of a task or a step, and the end of the run of a task as complete or incomplete. The run of a step ends with its step run. When you start a step of a task that is in the background, nothing plays, and no run is recorded.
- Progressions and habits: each session skip, and each level move up or down.
- Goals and achievements: each goal reached and each achievement earned.
- Definitions: each edit to a condition, a level, a habit, or a goal.
- Metric entries: each add, edit, and remove of a metric entry, with the old and new values.

Edits to one item in one editing session are recorded as one edit event. The session ends when you leave the item, or after 5 minutes without an edit. The event holds each field's value before the first edit and after the last edit. The event's time is the time of the last edit. An edit from another session in between starts a new event. When the later edits change every field back, the session records no event.

```text
10:00  you rename "Pay rent" to "Pay the rent"
10:03  you rename it "Pay December rent" and set it due Dec 18
10:04  you leave the task
    -> one edit event at 10:03: title "Pay rent" -> "Pay December rent", due none -> Dec 18
```

A step that stops partway and resumes later has one step run for each stretch, in time order. Each step run holds only the real time of its own stretch. The step's real time is the sum of its stretches.

```text
Stretch, estimate 60 s
07:00  its block ends at 15 s          -> step run: 15 s, Interrupted
08:00  resumes; block ends at 30 s     -> step run: 15 s, Interrupted
09:00  resumes, and its time runs out  -> step run: 30 s, Done
       Stretch's real time: 60 s
```

When you stop a run yourself, the step you were on also gets a step run that ended Interrupted. The step starts over at its next run, so that time does not count toward its later real time.

```text
Stretch, estimate 60 s
07:00  you stop the run at 15 s           -> step run: 15 s, Interrupted
08:00  starts over, and its time runs out -> step run: 60 s, Done
       Stretch's real time: 60 s
```

A step run that ended Interrupted holds the reason when the run stopped the step: the time of its view was up, or its block ended. A step run has no reason when you stop the run yourself. A step run from before the app saved reasons has none either. A step run that ended Skipped holds how long after its start you skipped the step. A step run of a routine in a block also names the run of the block.

```text
Clean the coffee machine, estimate 15 min
07:00  its view's 10 min are up at 7:10   -> step run: 10 min, Interrupted, the view's time was up
08:00  its block ends at 8:02             -> step run: 2 min, Interrupted, the block ended
09:00  you stop the run at 9:01           -> step run: 1 min, Interrupted
```

The place of a step run says where in the run the step was played. It holds the routines around the task, the task's place in the run, each group with its round, and the loop of the step. It also holds the position of the step among the steps of the run, so that a step that ran in the background keeps its place in the order.

```text
Task "Tabata" in the routine "Workout"
  group "Set" x 2
    group "Round" x 8: Work, Rest
    Set break
08:00  Work ends for the first time -> step run: Work
                                       Workout, Tabata, Set 1 of 2, Round 1 of 8, loop 1 of 1
08:04  Work ends in the second set  -> step run: Work
                                       Workout, Tabata, Set 2 of 2, Round 1 of 8, loop 1 of 1
```

A run can change the status of a task and its steps, and it can move the due date of a recurring task. Each of these events names the run that caused it.

```text
"Water plants" repeats every day and is due Mar 3
07:10  its last step ends in the run of "Morning" -> task "Water plants": Ready -> Done, by that run
                                                  -> task "Water plants": due Mar 3 -> Mar 4, by that run
```

Each finished loop is an event of its own with its own time, however it finished: in a run, by a check in the task editor, or by completing the task by hand.

```text
Step "10 push-ups", estimate 2 min, x 3 loops
15:00  you check off one loop with 3 min  -> event: "10 push-ups", loop 1 of 3, 3 min
15:10  you complete all steps by hand     -> event: "10 push-ups", loop 2 of 3, 2 min
                                          -> event: "10 push-ups", loop 3 of 3, 2 min, the step is Done
```

A step is an item of its own. Adding, deleting, renaming, or changing the estimate, the loop count, the wait for done setting, the runs in the background setting, the step start announcement setting, the list of sounds and vibrations at the start, or the music of a step is an event on that step, not on its task. The task records only the new order when its steps move. A step's events in one editing session merge the same way: a step added and then renamed in one session is one added event with its last title, and a step added and then deleted in the same session leaves no event.

```text
11:00  in "Clean kitchen", you add the step "Floor"
11:01  you rename it "Mop floor"
11:02  you rename "Dishes" to "Wash dishes"
11:03  you leave the task
    -> step "Mop floor": one added event at 11:01
    -> step "Wash dishes": one edit event at 11:02, title "Dishes" -> "Wash dishes"
```

The event of a changed list holds the whole old list and the whole new list, with the name that each sound had at that moment.

```text
11:00  in "Workout", you add the sound "Whistle" to the start of the step "Plank"
    -> step "Plank": one edit event, "Announcement" -> "Announcement, Whistle"
```

A step group is an item of its own, the same as a step. Adding, deleting, renaming, or changing the loop count of a group is an event on that group, not on its task. When steps move into or out of a group, the task records its new step order, with the group each step is in. A group's events in one editing session merge the same way as a step's. Ungrouping deletes the group and records the task's new step order. Deleting a group with its steps deletes the group and each of its steps. Moving a whole group records the task's new step order.

```text
09:00  in "Tabata", you group "Work" and "Rest"
09:01  you rename the group "Round"
09:02  you set "Round" to 8 loops
09:03  you move "Set break" into "Round"
09:04  you leave the task
    -> group "Round": one added event at 09:02, named "Round", with 8 loops
    -> task "Tabata": one edit event at 09:03, step order
       Work, Rest, Set break -> Round (Work, Rest, Set break)

10:00  you ungroup "Round"
    -> group "Round": one deleted event
    -> task "Tabata": step order Round (Work, Rest, Set break) -> Work, Rest, Set break
```

The step order names both groups of a step that is in a group inside a group, with the outer group first. Moving a group into or out of another group changes no event of the group, and records the task's new step order.

```text
11:00  in "Tabata", you move the group "Round" (Work, Rest) into the group "Set" (Set break)
11:01  you leave the task
    -> task "Tabata": one edit event at 11:00, step groups
       Work (Round), Rest (Round), Set break (Set)
       -> Work (Set › Round), Rest (Set › Round), Set break (Set)
```

A change to a task's category or tags is an edit of the task. The event holds the names of the category and the tags at that time, so a later rename or delete does not change it. When two tags have the same name, the event also names the tags above a nested one, such as Work › Planning.

```text
10:00  you give "Water plants" the tags Garden and Watering
10:01  you remove Garden, and leave the task
    -> task "Water plants": one edit event at 10:01, tags none -> Watering
11:00  you rename the tag Watering to "Plants"
    -> tag "Plants": one edit event, name "Watering" -> "Plants"
    -> the event at 10:01 still says Watering
```

A comment is an item of its own too. Its events in one editing session merge the same way: a comment added and then edited in one session is one added event with its last text, and a comment added and then deleted in the same session leaves no event.

An extra completion is one event on the task. It takes the place of the task's status changes to Done and back to Ready.

```text
"Meditate", due Dec 19, extra completions on
Dec 18 19:20  you complete it              -> event: extra completion, due Dec 19
Dec 18 21:00  its last step ends in a run  -> event: extra completion, due Dec 19, by that run
```

An undo removes the events it reverses, so the log keeps only what still stands. Undoing the completion of a recurring task removes its status changes and its due date move together. A redo records the change again as a new event.

```text
15:00  you mark "Floor" done with 5 min  -> event: Floor done, 5 min
15:01  you undo it                       -> the event is removed
15:02  you redo it                       -> event: Floor done, 5 min
```

Some values are fields on their item, updated by the item's own events:

| Item               | Field                    | Updated when                                                                                                 |
| ------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Task               | postpone count           | goes up by 1 when you postpone the task, goes down by 1 when that is undone, and resets to 0 on a completion |
| Task               | completion count         | goes up by 1 on a completion, and goes down by 1 when a completion is undone                                 |
| Task               | last completed at        | each completion, and each undo of the latest completion                                                      |
| Step               | latest 5 loop real times | each loop end, and each undo of a done                                                                       |
| Step               | learned estimate         | each change to its latest 5 loop real times                                                                  |
| Progression, habit | highest level reached    | each level move, including a move that is undone when a daily result changes                                 |

Every other value that a feature shows is computed when it is read, from the activity log, the metric entries, and the definition versions. Such values include a streak, the percentage of passing days, a progression's run count toward a level, and an average or a total over any window.

A device keeps the latest 90 days of the activity log and of metric entries. A value that needs older data is computed on the server and sent to the device. A device can cache a computed value together with the inputs it was computed from. A cached value is computed again only when one of its inputs changes.

A day's result follows from two inputs: the version of the definition that applied that day, and the metric entries inside that day's window. Editing a definition creates a new version from the moment of the edit, so days before the edit keep the earlier version. Adding, editing, or removing a metric entry changes the result of every day with a window that contains the entry.

Level moves and achievements follow from the daily results. A condition is judged each time a step ends or a metric entry is recorded. A condition is met at the moment of the step or entry that meets it, such as the water entry that reaches 70 oz on the 12th day of "70 oz every day for 12 days". When a daily result changes, Run My Day judges the later level moves and achievements again. A level move that no longer happens is undone, and an achievement that is no longer earned is removed.

Example: the water habit's level 2 has the condition "70 oz in any 1 day". The habit moves up to level 3 after 12 passing days in a row.

On Nov 11 you edit level 2 to 80 oz. On Nov 12 the daily results are:

| Days      | You drink   | Judged with              | Result |
| --------- | ----------- | ------------------------ | ------ |
| Nov 1-10  | 72 oz a day | level 2 version 1: 70 oz | passed |
| Nov 11-12 | 82 oz a day | level 2 version 2: 80 oz | passed |

On Nov 12 the streak reaches 12 days. The habit moves up to level 3, and you earn the achievement "Reached L3".

On Nov 13 you remove a 16 oz entry from Nov 3:

| Day               | Before        | After                                        |
| ----------------- | ------------- | -------------------------------------------- |
| Nov 3 total       | 72 oz, passed | 56 oz, missed (judged with version 1: 70 oz) |
| Nov 1-2, Nov 4-12 | passed        | passed (inputs unchanged)                    |
| Streak on Nov 12  | 12 days       | 9 days                                       |
| Level             | 3             | 2 (the move up is undone)                    |
| "Reached L3"      | earned        | removed                                      |

You can edit a past step's real time, and you can delete a past run. Deleting a run removes everything the run recorded: its step statuses, real times, and metric entries. The activity log records each edit and each deletion with the old values. Counts, learned estimates, reports, and daily results then use the changed data, the same as after an edit to a metric entry.

```text
Tue  "Stretch" recorded 25 min; it took 10 min
Wed  you edit it to 10 min -> its learned estimate uses 10 min

Tue  you started "Morning" by mistake; Stretch Interrupted, 2 min
Wed  you delete that run -> its records are removed
```
