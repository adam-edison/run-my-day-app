# Progressions

## Progression

A progression is an ordered list of levels. Each level is a whole training plan: a set of sessions and one rotation for them. For example, a push-up progression starts at 10 push-ups twice a week. It moves to four times a week, then to changing sets and reps, then to a two-week rotation of push-up types such as handstand push-ups one day and triangle push-ups another. Exactly one level is active at a time.

## Session

A session is a planned bout of practice inside a progression level, such as "Tree pose" or "Wide push-ups". A session has a title, steps, and an estimate, and its steps record metrics, the same as a task. A session is not a task: it has no repeat, no due date, no unlock conditions, and no place in a project or a task view. The level's rotation sets when a session is due. You can also run a session on demand.

A session belongs to exactly one level of one progression. When two levels or two progressions use the same exercise, each has its own session with its own events in the activity log. Progress across them is tracked through a shared metric, such as "Tree hold, seconds".

## Rotation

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

## Levels in your day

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

