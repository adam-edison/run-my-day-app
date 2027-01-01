# Overview

Each setting controls only its own behavior. No setting changes what another setting does.

## How work reaches your day

```mermaid
flowchart LR
    Calendar["Blocks calendars<br/>(read-only)"] -->|title match| Block
    Appointments["Appointments calendar<br/>(read-only)"] -->|takes time out of| Block
    Block -->|has, in order| Routine
    Block -->|has, in order| TaskView["Task view"]
    Routine -->|entry, in order| Task
    Routine -->|entry, in order| Progression
    Routine -->|entry, in order| TaskView
    Routine -->|entry, in order, one level deep| Routine
    TaskView -->|filter matches| Task
```

A routine entry never loops. Steps and groups loop.

You can also run any routine, task, or session on demand, without the calendar. Only one run goes at a time, and whatever starts pauses everything else.

A run always follows what was defined when it started. This is true for every kind of run and everything in it. Any change you make applies from the next run. A task view keeps its filter, sort, and limit in the same way, but the tasks that match it can change during the run. A paused run is still the same run. A run that you stop and start again is a new run. In a block, the block's list also stays as it was at the start, as blocks.md describes.

```text
07:00  Morning routine run starts: Shower, Pack gym bag, Vitamins
07:05  you add "Stretch" to Morning routine -> saved
       this run still plays Shower, Pack gym bag, Vitamins
next day 07:00  Morning routine plays Shower, Pack gym bag, Vitamins, Stretch
```

```text
Tabata, repeats daily, due Dec 1
  Group "Round"  x 8 loops: Work

during a run of Tabata, you...
  change "Round" to x 3 loops   -> this run plays 8 rounds, then Tabata completes; the next run plays 3
  change "Round" to x 10 loops  -> this run plays 8 rounds, then Tabata completes; the next run plays 10
  add the step "Stretch"        -> this run plays without it, then Tabata completes; the next run plays it too
  complete Tabata by hand       -> Tabata is due Dec 2 at once; this run plays its other rounds,
                                   only the History records them, and the next run plays 8
```

## Inside a progression

```mermaid
flowchart LR
    Progression -->|one active at a time| Level["Level<br/>(a full plan)"]
    Level -->|contains| Session
    Level -->|schedules by| Rotation
    Session -->|ordered, at least one| Step
```

## Inside a task

```mermaid
flowchart LR
    Task -->|ordered, at least one| Step
    Task -->|ordered| Group
    Group -->|ordered| Step
    Group -->|ordered, one level deep| Group
```

Any step or group can loop a set number of times.

## Task fields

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

## Metrics and habits

```mermaid
flowchart LR
    Step -->|records| Metric
    FreeEntry["Free entry"] -->|records| Metric
    Habit -->|measures| Metric
```

## What conditions drive

```mermaid
flowchart LR
    Condition["Condition<br/>(checks the activity log)"] -->|unlocks| Task
    Condition -->|moves level up / down| Progression
    Condition -->|moves level up / down| Habit
    Condition -->|completes| Goal
```

## Achievements

```mermaid
flowchart LR
    Goal -->|reached| Achievement
    Progression -->|first move up to a level| Achievement
    Habit -->|first move up to a level| Achievement
```
