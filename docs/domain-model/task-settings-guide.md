# Task Settings Guide

This guide explains each task setting with examples, and how settings combine. Every setting should be easy to predict by intuition. When a setting needs this guide to make sense, its explanation belongs in the app next to the setting.

## Repeats

A recurring task is one task. Each time you complete it, its due date moves forward. Repeats follow TickTick's repeat model, with dates counted by your days, which start at "day starts at".

### By due dates, by completion date, or by specific dates

| Type               | Example                                                            | Good for                   |
| ------------------ | ------------------------------------------------------------------ | -------------------------- |
| By due dates       | daily; weekly on Monday, Wednesday, and Friday; monthly on the 1st | most repeating work        |
| By completion date | 7 days after completion                                            | work where the gap matters |
| By specific dates  | March 3, April 19, June 2                                          | dates that follow no rule  |

Presets such as daily, weekly, every weekday, monthly, and yearly are shortcuts for a repeat by due dates.

Rotations belong to progression levels, not to tasks.

### By due dates or by completion date

Both behave the same when you finish on the due date. They differ when you finish late or early.

Example: "Water plants", due Monday the 1st.

|                         | Finished on time, Monday the 1st | Finished late, Thursday the 4th       | Finished early, Saturday the 30th    |
| ----------------------- | -------------------------------- | ------------------------------------- | ------------------------------------ |
| Weekly on Monday        | next: Monday the 8th             | next: Monday the 8th                  | next: Monday the 8th                 |
| 7 days after completion | next: Monday the 8th             | next: Thursday the 11th, 7 days later | next: Saturday the 6th, 7 days later |

- **By due dates keeps the rhythm.** Mondays stay Mondays.
- **By completion date keeps the gap.** There are always 7 days between waterings.

| Rhythm matters: by due dates                            | Gap matters: by completion date                                 |
| ------------------------------------------------------- | --------------------------------------------------------------- |
| Trash out Monday night, because the truck comes Tuesday | Water plants, because watering Thursday then Monday is too soon |
| Team report every Friday                                | Haircut 6 weeks after the last one                              |
| Rent on the 1st                                         | New toothbrush 3 months after the last one                      |

### Finishing late by due dates

By due dates, the next due date comes after the old due date, even when that date has passed. With "Keep them all", each missed date is owed.

| Task                     | Due             | Completed     | Next due date                |
| ------------------------ | --------------- | ------------- | ---------------------------- |
| Stretch, daily           | Thursday Dec 10 | Sunday Dec 13 | Friday Dec 11, still overdue |
| Rent, monthly on the 1st | December 1      | December 3    | January 1                    |

### Skip weekends

A daily pattern can skip weekends. A date on a Saturday or a Sunday is dropped, and the pattern keeps counting from it.

| Task                        | Due              | Occurrences                                                  |
| --------------------------- | ---------------- | ------------------------------------------------------------ |
| Every 3 days, skip weekends | Wednesday Dec 16 | Wednesday Dec 16, Tuesday Dec 22: Saturday Dec 19 is dropped |
| Daily, skip weekends        | Friday Dec 18    | Friday Dec 18, Monday Dec 21                                 |

### Days of the month

Monthly and yearly repeats take their day from the due date. A day of the month skips each month without it. The last day of the month never skips.

| Due date             | Rule                        | Occurrences                                                  |
| -------------------- | --------------------------- | ------------------------------------------------------------ |
| January 31           | Monthly on the 31st         | January 31, March 31, May 31: February and April are skipped |
| January 31           | Monthly on the last day     | January 31, February 28, March 31, April 30                  |
| Thursday December 17 | Monthly on the 3rd Thursday | December 17, January 21, February 18                         |
| February 29, 2028    | Yearly on February 29       | February 29, 2028, then February 29, 2032                    |

### Moving the due date

Moving the due date moves only this due date; the chosen days and the gap count on from the new due date.

| Task                                   | You move the due date                     | You finish it on the new due date, and the next due date is |
| -------------------------------------- | ----------------------------------------- | ----------------------------------------------------------- |
| Take out recycling, weekly on Thursday | from Thursday the 11th to Friday the 12th | Thursday the 18th                                           |
| Sprint review, every 2 weeks on Monday | from Monday Dec 28 to Monday Jan 4        | Monday Jan 18                                               |

### Ends

A repeat by due dates or by completion date ends never, on a date, or after a number of times. An end after a number of times counts completions only, and keeps the number as you set it. When no due date is left, completing the task completes it for good and removes its repeat.

| Task                                 | Due    | Completions                                              |
| ------------------------------------ | ------ | -------------------------------------------------------- |
| Daily, ends after 2 times            | Dec 16 | Dec 16 moves it to Dec 17. Dec 17 completes it for good. |
| Daily, ends on Dec 17                | Dec 16 | Dec 16 moves it to Dec 17. Dec 17 completes it for good. |
| By specific dates, Dec 16 and Dec 18 | Dec 16 | Dec 16 moves it to Dec 18. Dec 18 completes it for good. |

"Antibiotics", daily, ends after 3 times, due Dec 16, shows "3 times · 0 done, 3 left". Completed on Dec 16, it is due Dec 17 and shows "3 times · 1 done, 2 left". Changing the number to 10 shows "10 times · 1 done, 9 left". A number of 1 is refused, because 1 completion is already done.

### Months after completion

A repeat by completion date in months ends on the last day of a month that is too short.

| Task                    | Completed        | Next due date                  |
| ----------------------- | ---------------- | ------------------------------ |
| Pay card, 1 month after | January 31, 2027 | February 28, 2027              |
| Pay card, 1 month after | January 31, 2028 | February 29, 2028, a leap year |

### Due time

A move to the next due date keeps the due time and its time zone. "Vitamins", daily, due Monday 08:00, completed Monday, is next due Tuesday 08:00.

### Clearing the due date

A repeat needs a due date. Clearing the due date of a recurring task also removes its repeat. The task becomes a one-time task without a due date.

### Canceling

Canceling a recurring task keeps its repeat. The task stays Canceled and does not come back while it is Canceled. Its due date does not move. "Stretch", daily, due Monday, canceled on Monday, stays Canceled and due Monday. Set back to Ready and completed on Tuesday, it is next due Tuesday.

### If you miss one: keep them all, keep just one, or skip it

This setting applies to repeats by due dates and by specific dates. "Keep just one" is only for repeats by due dates. The setting decides what happens to the dates you miss.

Example: "Push-ups", weekly on Monday, Wednesday, and Friday. You were sick on Monday and Wednesday, and today is Friday.

- **Keep them all** (default): every missed one stays due. The task is overdue from Monday. Completing it moves the due date to Wednesday, the next occurrence after the old due date. That date has passed, so the task is overdue again, and you work through each missed date.
- **Keep just one:** one stays due, however many you missed. The task is overdue from Monday. Completing it moves the due date to next Monday, the next occurrence after today.
- **Skip it:** the missed ones are dropped, and the task is never overdue. It is due Friday on Friday. Its steps start fresh, and a Started task goes back to Ready.

| Obligations: keep them all                                | Practices: keep just one                         |
| --------------------------------------------------------- | ------------------------------------------------ |
| Rent: March and April are both still owed                 | Push-ups: three sessions on Friday help nobody   |
| Client invoice: each month bills different hours          | Water plants: watering twice today drowns them   |
| Timesheet: each week is a separate record                 | Clean kitchen: one clean covers the missed weeks |
| Quarterly tax estimate: Q1 does not go away when Q2 comes | Vitamins: never double up on a missed dose       |

A repeat by specific dates offers "Keep them all" and "Skip it". "Watch the lecture", with "Skip it", by specific dates Dec 16 and Dec 18, becomes Canceled on Dec 19, because it has no next date. Its repeat stays as set.

### If you miss it: keep it overdue, or move it to the next day

This setting applies to one-time tasks and to repeats by completion date.

- **Keep it overdue** (default): "Pay rent", due Monday, is overdue on Tuesday, and it stays overdue until you do it.
- **Move it to the next day:** "Call the bank", due Monday 18:00, is due Tuesday 18:00 on Tuesday, with its done steps and status kept. It is never overdue.

## Extra completions

The extra completions setting is separate from the due date and the repeat. With it on, the task plays in every run that reaches it, even when it is not due. A task without a due date is never due. A completion while it is not due is an extra completion: the due date, the postpone count, and "ends after N times" stay as they were.

"Meditate", daily, due Tuesday, extra completions on. You complete it Tuesday morning, and it is due Wednesday. You run an extra meditation session Tuesday evening, and Meditate plays again. Completing it then is an extra completion. Meditate is Ready again, and it stays due Wednesday.

## Progression level schedules

A progression level has sessions, not tasks. A session has steps like a task, but no repeat of its own. A level's schedule is a rotation: an ordered list of slots, where each slot plays one of the level's sessions or is a rest day.

Example: a 14-day rotation of standing postures with 2 rest days.

| Day  | 1    | 2       | 3        | 4     | 5    | 6     | 7         | 8        | 9          | 10   | 11         | 12     | 13   | 14   |
| ---- | ---- | ------- | -------- | ----- | ---- | ----- | --------- | -------- | ---------- | ---- | ---------- | ------ | ---- | ---- |
| Slot | Tree | Warrior | Triangle | Chair | rest | Eagle | Half moon | Mountain | Warrior II | Tree | Side angle | Dancer | Gate | rest |

When you miss a day or skip a session, the rotation stays on the same slot, and every later slot shifts by a day. Example: you are sick on day 3. On day 4, the rotation is still on Triangle, and Chair moves to day 5.
