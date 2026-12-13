# Tasks

## Task view

A task view is a saved filter and sort over tasks. It is the only way a task outside a routine reaches a block. A filter can include or exclude tasks that belong to a routine. A filter condition can match tasks with an ID in a list you choose, such as "Prep slides" and "Call bank". A filter is a group, as in a Notion view. A group matches all or any of its conditions. Each condition is a field condition or another group. A filter nests at most 3 group levels deep. A filter with no conditions matches every task. Example: a filter that matches any of (tag "writing", ID in ["Prep slides"]) shows every task tagged "writing" and also "Prep slides".

## Task

A task title must contain text. The app trims leading and trailing whitespace using the ECMAScript whitespace and line terminator set. The database requires titles to be stored in that trimmed form.

A task has an ordered list of steps, with at least one step. A new task gets one step with the same title as the task. A task's estimate is the sum of its steps' estimates.

A task can have a due date, with an optional due time. A due time is a clock time: "due Friday 02:00" means 02:00 on calendar Friday. A due date without a time lasts until your day ends: with the day starting at 4:00, "due Friday" ends at 4:00 on Saturday. A "day starts at" setting, 4:00 by default, sets which date counts as today for every day rule, such as due today and repeats. Every day rule uses the time zone stored in your settings. The time zone setting is Automatic by default. With Automatic, the time zone follows the device you are using. You can choose a fixed time zone instead. A fixed time zone does not change when you travel.

```text
Day starts at 4:00. It is 1:00 on calendar Friday, and you are still up from Thursday.

"due Thu"         (no time)  -> still due today; your Thursday ends at 4:00
"due Fri"         (no time)  -> due tomorrow, your Friday
"due Fri 02:00"   (time)     -> due in 1 hour, by the clock
```

A "first day of the week" setting, Monday by default, sets where each week starts for every weekly rule, such as a weekly window or a week-over-week report.

A change to "day starts at" takes effect at once: today ends at the new time. Past days keep the boundaries they had.

```text
Tue 14:00  you change "day starts at" from 4:00 to 6:00
           -> today, Tuesday, ends at 06:00 Wednesday
           -> Monday still ended at 04:00 Tuesday
```

When the time zone in your settings changes, today keeps its date and ends at "day starts at" in the new time zone. A date is never skipped or repeated. A day with a daylight saving change is 23 or 25 hours long.

```text
Day starts at 4:00. Tuesday 22:00 Eastern, you land in Los Angeles.
Time zone changes to Pacific: it is now Tuesday 19:00 Pacific.
-> Tuesday ends at 04:00 Wednesday Pacific, 3 hours longer
```

A recurring task is one task with a due date that moves forward each time you complete it. A missed recurring task stays overdue until you complete it or move its due date yourself.

A recurring task's repeat builds on TickTick's repeat model. The [task settings guide](task-settings-guide.md) explains each setting with examples.

A repeat has either a repeat rule or repeat dates:

- **Repeat rule:** a calendar pattern or a repeat by completion date.
- **Repeat dates:** a list of dates.

A calendar pattern has one of three shapes:

- **Weekly:** every N weeks, on one or more chosen days of the week.
- **Monthly:** every N months, on a chosen day of the month, on the last day of the month, or at a position, such as the 2nd Tuesday or the last weekday.
- **Yearly:** every N years, on a chosen month and day.

A repeat by completion date is N days, weeks, months, or years after you complete the task. It has no chosen days.

The presets fill in a calendar pattern from the due date. Daily chooses all seven days of the week, and every weekday chooses Monday to Friday. Weekly chooses the due date's day of the week, monthly its day of the month, and yearly its month and day.

An occurrence is one date that a repeat falls on.

A calendar pattern sets the next due date to its next occurrence after the later of the old due date and today. A repeat by completion date sets the next due date N days, weeks, months, or years after the day you complete the task, even when that comes before the old due date.

A chosen day of the month skips each month without that day, such as the 31st in April. February 29 skips the years without it. To repeat at the end of every month, choose the last day of the month.

The due date and the repeat rule are independent of each other. Moving the due date by hand moves only that due date, and the dates after it still follow the rule. The moved due date takes the place of the occurrence it came from: after you complete it, the next due date is the next occurrence after both the moved due date and the occurrence it replaced. To repeat on another day, you change the repeat rule.

A calendar pattern every 2 or more weeks, months, or years also fixes which weeks, months, or years count. It counts from the due date the task has when you set the rule. When you move the due date of such a task, Run My Day asks whether to move only this due date or to shift the schedule, and shows the next due date for each choice. Shifting the schedule counts the following weeks, months, or years from the week, month, or year of the new due date. The chosen days stay the same.

Canceling a recurring task ends its repeat. The task stays Canceled, and its due date does not move.

A calendar pattern has an "if missed" setting. **Stay overdue**, the default, moves the due date to the next occurrence after today. **Owe all** moves it to the next occurrence after the old due date, so every missed date is owed. **Move on** never makes the task overdue: when the day ends without a completion, the due date moves to the next occurrence.

A repeat ends never, on a date, or after a number of repeats.

A task has one status. There are six fixed statuses, in this order: Inbox, Backlog, Ready, Started, Done, and Canceled. Statuses cannot be added, renamed, or removed. Task view filters can match one or more statuses.

The Inbox status marks a new task that has not been reviewed yet. You can quick capture a task from any screen. A task created by quick capture, by an import, or by an AI tool gets the Inbox status. A task with the Inbox status cannot run. Inbox tasks are hidden from task views unless a filter includes the Inbox status.

A task created in the task editor gets the Ready status. You move a task to Backlog, or create it in Backlog, when you don't plan to do it soon.

A task in the inbox is reviewed with one of these actions:

- Accept moves the task to Ready.
- Decline moves the task to Canceled.
- Mark as duplicate moves the task to Canceled and links it to the existing task.
- Snooze hides the task from the inbox until a time you choose. The task keeps the Inbox status.

Example: during the Morning routine you add the task "Call the dentist" by quick capture. "Call the dentist" gets the Inbox status, and the routine keeps going. That evening you accept it, and it moves to Ready.

A task has one priority from a fixed set: no priority, low, medium, high, or urgent. A new task has no priority.

A task has at most one category and any number of tags. Categories have an order you set. Tags have an order you set. Tags can nest up to three levels deep. A filter on a parent tag also matches tasks tagged with any tag nested under it.

```text
Home
+-- Garden
|   +-- Watering      "Water plants" is tagged Home/Garden/Watering
+-- Kitchen

filter on "Home"   -> matches "Water plants"
filter on "Garden" -> matches "Water plants"
```

A task has notes: one Markdown text with the current facts. Notes can have links, embedded images, and collapsible sections. A task also has comments: a dated log of entries, each of which can have images. You can edit or delete a comment. The activity log records each comment edit and deletion with the old text.

A task's skip count is the number of times you skipped it since you last completed it. The skip count is a field on the task. Only skips you choose count. A block that ends before reaching a task does not raise its skip count: the task stays due. A task that block events keep ending before is unscheduled as Overbooked.

Skipping a task means "not now", for every task, one-time or recurring. A skip changes nothing on the task: its due date stays the same, and a task without one stays without one. The skip raises the task's skip count. To pass an occurrence of a recurring task, you move its due date yourself.

```text
"Fix sink" (one-time, no due date), in the morning routine

Mon  you skip it  -> skip count 1, still no due date
Tue  it plays again

"Water plants", repeats Mon, Wed, Fri, due Mon

Mon  you skip it  -> still due Mon, skip count 1
Tue  overdue; it plays again
```

Tasks have no subtasks.
