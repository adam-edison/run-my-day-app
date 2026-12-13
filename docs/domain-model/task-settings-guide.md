# Task Settings Guide

This guide explains each task setting with examples, and how settings combine. Every setting should be easy to predict by intuition. When a setting needs this guide to make sense, its explanation belongs in the app next to the setting.

## Repeats

A recurring task is one task. Each time you complete it, its due date moves forward. A skip means "not now" and leaves the due date where it is. A missed recurring task stays overdue until you complete it or move its due date.

### Repeat rule or repeat dates

| Kind                                                  | Example                                                                              | Good for                  |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------- |
| Repeat rule: a calendar pattern or by completion date | weekly on Monday, Wednesday, and Friday; monthly on the 1st; 7 days after completion | most repeating work       |
| Repeat dates: a list of dates                         | March 3, April 19, June 2                                                            | dates that follow no rule |

Presets such as daily, weekly, monthly, yearly, and every weekday are shortcuts for a repeat rule.

Rotations belong to progression levels, not to tasks.

### Calendar pattern or by completion date

Both behave the same when you finish on the due date. They differ only when you finish late or early.

Example: "Water plants", due Monday the 1st.

|                         | Finished on time, Monday the 1st | Finished late, Thursday the 4th       | Finished early, Saturday the 30th    |
| ----------------------- | -------------------------------- | ------------------------------------- | ------------------------------------ |
| Weekly on Monday        | next: Monday the 8th             | next: Monday the 8th, 4 days later    | next: Monday the 8th, 9 days later   |
| 7 days after completion | next: Monday the 8th             | next: Thursday the 11th, 7 days later | next: Saturday the 6th, 7 days later |

- **A calendar pattern keeps the rhythm.** Mondays stay Mondays. A late finish shortens the gap before the next one. Weekly on Monday, finished on Tuesday the 2nd, is next due Monday the 8th.
- **By completion date keeps the gap.** There are always 7 days between waterings. This holds even far ahead of the due date: due Wednesday the 30th and watered Saturday the 12th, the next due date is Saturday the 19th.

| Rhythm matters: calendar pattern                        | Gap matters: by completion date                                 |
| ------------------------------------------------------- | --------------------------------------------------------------- |
| Trash out Monday night, because the truck comes Tuesday | Water plants, because watering Thursday then Monday is too soon |
| Team report every Friday                                | Haircut 6 weeks after the last one                              |
| Rent on the 1st                                         | New toothbrush 3 months after the last one                      |

### Days of the month

A chosen day of the month skips each month without it. The last day of the month never skips.

| Rule                    | Occurrences                                                  |
| ----------------------- | ------------------------------------------------------------ |
| Monthly on the 31st     | January 31, March 31, May 31: February and April are skipped |
| Monthly on the last day | January 31, February 28, March 31, April 30                  |
| Yearly on February 29   | February 29, 2028, then February 29, 2032                    |

### Moving the due date of a recurring task

Moving the due date never changes the repeat rule by itself. The moved due date takes the place of the occurrence it came from, so that occurrence does not come back.

| Task                                   | You move the due date                     | You finish it on the new due date, and the next due date is |
| -------------------------------------- | ----------------------------------------- | ----------------------------------------------------------- |
| Take out recycling, weekly on Thursday | from Thursday the 11th to Monday the 8th  | Thursday the 18th                                           |
| Take out recycling, weekly on Thursday | from Thursday the 11th to Friday the 12th | Thursday the 18th                                           |
| Payday, every 2 weeks on Friday        | from Friday Dec 25 to Thursday Dec 24     | Friday Jan 8                                                |

To take it out on Mondays from now on, change the rule to weekly on Monday.

A pattern every 2 or more weeks, months, or years also fixes which weeks, months, or years count. When you move its due date, Run My Day asks whether to move only this due date or shift the schedule, and shows the next due date for each choice.

| Task                                   | You move the due date          | Only this due date: next | Shift the schedule: next |
| -------------------------------------- | ------------------------------ | ------------------------ | ------------------------ |
| Sprint review, every 2 weeks on Monday | Monday Dec 28 to Monday Jan 4  | Monday Jan 11            | Monday Jan 18            |
| Sprint review, every 2 weeks on Monday | Monday Dec 28 to Monday Dec 21 | Monday Jan 11            | Monday Jan 4             |

A lengthened or shortened sprint shifts the schedule. Shifting keeps the chosen days, and counts the following weeks from the week of the new due date.

### Cadences that change often

A cadence that changes often, such as sprints that holidays lengthen, or appointments, works best on your calendar. A calendar event starts the block with the same title, and the block brings in its work. The calendar shows every coming date, and moving one event changes only that event or the events after it.

### If missed: stay overdue, owe all, or move on

This setting applies only to calendar patterns. It decides where the due date moves after a late completion.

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
