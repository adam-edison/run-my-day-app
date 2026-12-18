# Conditions

## Condition

A condition is a check against your completions, metric values, and dates. Unlock conditions, habits, goals, and progression levels all use the same condition concept.

## Unlock conditions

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

| Time window                | Example task                      |
| -------------------------- | --------------------------------- |
| every year, Oct 1 - Mar 31 | Wipe condensation off the windows |
| every month, day 1 - day 5 | Pay bills                         |
| every week, Sat - Sun      | Mow lawn                          |
| every day, 06:00 - 10:00   | Take vitamins                     |
| once, Dec 1 - Dec 24 2026  | Buy gifts                         |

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

Deleting anything that an unmet condition points at is refused, such as a level that an unreached goal points at. A task is never deleted, and archiving a task that another task's unlock condition points at is refused.
