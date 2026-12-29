# Metric

A metric is a measured value. A step can record a metric value. You can also add, edit, or remove metric entries directly.

A metric has one of three kinds: count, balance, or interval.

- A **count** metric adds up its entries over a window, such as water drunk or push-ups done. Each entry is a number from 0 to 999,999.999, with up to 3 decimal places. Any further decimal places are cut off, not rounded, so 1.2349 becomes 1.234.
- A **balance** metric tracks a running amount, such as pills left. Each entry is a change, positive or negative, or a set entry with an absolute value. The current value is the latest set entry plus every change after it. A new balance metric starts from a set entry that you record. You correct a balance with another set entry.

Every task, step, and routine also has system metrics, computed from the activity log with no entries to record: time spent, from the real times of its runs, completions, and misses. Conditions, habits, and goals can use them like any other metric.

A step is missed for a day when its task was due that day, the step's unlock conditions were met, and the day ended with the step not done. A skip in a run does not change that. A miss is judged only at the end of the day. A step done later the same day is not missed. A step done on a later day records a miss on its due day and the completion on the day it is done. A task is missed for a day when any of its steps is missed that day, and it counts at most one miss a day. A routine is missed for a day when any of its tasks is missed that day. A miss is recorded for one-time and recurring tasks alike, whatever the task's setting for a missed due date.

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
  uses the system metric: time spent on the task "Meditate"
Mon  Meditate ran 12 min -> passed
Tue  Meditate ran 6 min  -> missed
```

Time spent and completions also add up by category and by tag. A run counts for the category and the tags its task had when it ran. A tag's total includes every tag nested under it.

When you rename a metric, its past entries take the new name, and goals and charts that use it keep working.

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

A metric has a measurement dimension, such as volume or weight. An entry in a standard unit is stored as you entered it, such as 16 fl oz, and is converted when a rule or a display needs another unit of the same dimension, such as ml. A custom unit is a named amount of a standard unit, such as "bottle of water" = 16 fl oz. You define a custom unit once in your settings, and every metric with the same dimension can use it.

A custom unit is only for entering a value. Run My Day converts the value to the standard unit before it stores the entry, and it stores only the standard unit's value. A custom unit is never a display unit: totals, entries, and conditions always show a standard unit. Changing or deleting a custom unit changes no entry.

```text
"bottle of water" = 16 fl oz
Mon  you log 2 bottles -> recorded as 32 fl oz
Fri  you change "bottle of water" to 20 fl oz
     Monday stays 32 fl oz; 2 bottles logged now -> 40 fl oz
Sat  you delete "bottle of water"
     Monday stays 32 fl oz; Friday stays 40 fl oz

Display unit of "Water": fl oz, ml, or any other standard volume unit
  "bottle of water" -> not offered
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

- **Metric:** any metric. A system metric can be filtered by category, tag, task, routine, or step.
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

| Mode   | When the step is done                                       |
| ------ | ----------------------------------------------------------- |
| Fixed  | records a fixed value with no question, such as 10 push-ups |
| Prompt | asks for the value; the next step starts after you answer   |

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

Steps record metrics. Loops do not. A step records its metrics every time it ends. Looping repeats the step, and each repetition ends the step, so each repetition records. With a Fixed metric, every repetition records the same fixed value. With a Prompt metric, each repetition can record a different value.

```text
Step "10 push-ups", x 3 loops, metric "push-ups", mode Prompt
step ends (1st) -> "How many push-ups?" 10
step ends (2nd) -> "How many push-ups?" 9
step ends (3rd) -> "How many push-ups?" 7    -> 3 entries
```

A step records its metrics however it ends: when you confirm done, or when its time runs out without "wait for done". The next step starts only after every metric of the step is recorded. A prompt is answered with its value only.
