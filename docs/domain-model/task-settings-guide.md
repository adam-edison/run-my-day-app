# Task Settings Guide

This guide explains each task setting with examples, and how settings combine. Every setting should be easy to predict by intuition. When a setting needs this guide to make sense, its explanation belongs in the app next to the setting.

## Repeats

A recurring task is one task. Each time you complete it, its due date moves forward. A skip means "not now" and leaves the due date where it is. A missed recurring task stays overdue until you complete it or move its due date.

### Repeat rule or repeat dates

| Kind                                               | Example                                                     | Good for                  |
| -------------------------------------------------- | ----------------------------------------------------------- | ------------------------- |
| Repeat rule: every N days, weeks, months, or years | weekly on Monday, Wednesday, and Friday; monthly on the 1st | most repeating work       |
| Repeat dates: a list of dates                      | March 3, April 19, June 2                                   | dates that follow no rule |

Presets such as daily, weekly, monthly, yearly, and every weekday are shortcuts for a repeat rule.

Rotations belong to progression levels, not to tasks.

### By due date or by completion date

Both settings behave the same when you finish on the due date. They differ only when you finish late or early.

Example: "Water plants", every 7 days, due Monday the 1st.

|                    | Finished on time, Monday the 1st | Finished late, Thursday the 4th       | Finished early, Saturday the 30th    |
| ------------------ | -------------------------------- | ------------------------------------- | ------------------------------------ |
| By due date        | next: Monday the 8th             | next: Monday the 8th, 4 days later    | next: Monday the 8th, 9 days later   |
| By completion date | next: Monday the 8th             | next: Thursday the 11th, 7 days later | next: Saturday the 6th, 7 days later |

- **By due date keeps the rhythm.** Mondays stay Mondays. A late finish shortens the gap before the next one.
- **By completion date keeps the gap.** There are always 7 days between waterings. A late finish moves everything later. This holds even far ahead of the due date: due Wednesday the 30th and watered Saturday the 12th, the next due date is Saturday the 19th.

| Rhythm matters: by due date                             | Gap matters: by completion date                                 |
| ------------------------------------------------------- | --------------------------------------------------------------- |
| Trash out Monday night, because the truck comes Tuesday | Water plants, because watering Thursday then Monday is too soon |
| Team report every Friday                                | Haircut every 6 weeks                                           |
| Rent on the 1st                                         | New toothbrush every 3 months                                   |

### Moving the due date of a recurring task

Moving the due date never changes the repeat rule. A repeat by due date keeps following its rule from the date the rule started.

Example: "Take out recycling", weekly, set on Thursday the 4th.

| You move the due date                     | You finish it on the new due date, and the next due date is |
| ----------------------------------------- | ----------------------------------------------------------- |
| from Thursday the 11th to Monday the 8th  | Thursday the 11th                                           |
| from Thursday the 11th to Friday the 12th | Thursday the 18th                                           |

To take it out on Mondays from now on, change the rule to weekly on Monday.

### If missed: stay overdue, owe all, or move on

This setting applies only to repeats by due date. It decides where the due date moves after a late completion.

Example: "Push-ups", weekly on Monday, Wednesday, and Friday. You were sick, and on Friday the task is overdue from Monday.

- **Stay overdue** (default): the due date moves to the next occurrence after today, which is next Monday. Wednesday and Friday are not owed.
- **Owe all:** the due date moves to the next occurrence after the old due date, which is Wednesday. That date has passed, so the task is overdue again, and you work through each missed date.
- **Move on:** a missed date passes, and the task is never overdue. When the day ends without a completion, the due date moves to the next occurrence. On Friday the task is due Friday.

| Practices: stay overdue                          | Obligations: owe all                                      |
| ------------------------------------------------ | --------------------------------------------------------- |
| Push-ups: three sessions on Friday help nobody   | Rent: March and April are both still owed                 |
| Water plants: watering twice today drowns them   | Client invoice: each month bills different hours          |
| Clean kitchen: one clean covers the missed weeks | Timesheet: each week is a separate record                 |
| Vitamins: never double up on a missed dose       | Quarterly tax estimate: Q1 does not go away when Q2 comes |

### Ends

A repeat ends never, on a date, or after a number of repeats.

## Progression level schedules

A progression level has sessions, not tasks. A session has steps like a task, but no repeat of its own. A level's schedule is a rotation: an ordered list of slots, where each slot plays one of the level's sessions or is a rest day.

Example: a 14-day rotation of standing postures with 2 rest days.

| Day  | 1    | 2       | 3        | 4     | 5    | 6     | 7         | 8        | 9          | 10   | 11         | 12     | 13   | 14   |
| ---- | ---- | ------- | -------- | ----- | ---- | ----- | --------- | -------- | ---------- | ---- | ---------- | ------ | ---- | ---- |
| Slot | Tree | Warrior | Triangle | Chair | rest | Eagle | Half moon | Mountain | Warrior II | Tree | Side angle | Dancer | Gate | rest |

When you miss a day or skip a session, the rotation stays on the same slot, and every later slot shifts by a day. Example: you are sick on day 3. On day 4, the rotation is still on Triangle, and Chair moves to day 5.
