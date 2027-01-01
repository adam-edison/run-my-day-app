# Tasks

## Task view

A task view is a saved filter and sort over tasks. A block has task views in its list, and a routine can have them as entries. It is the only way a task that is not an entry of a routine reaches a block. A filter can include or exclude tasks that belong to a routine. A filter condition can match tasks with an ID in a list you choose, such as "Prep slides" and "Call bank". A filter is a group, as in a Notion view. A group matches all or any of its conditions. Each condition is a field condition or another group. A filter nests at most 3 group levels deep. A filter with no conditions matches every task. Example: a filter that matches any of (tag "writing", ID in ["Prep slides"]) shows every task tagged "writing" and also "Prep slides".

A task view has a name. A name must contain text, and the app trims it the same way as a task title. Two views can have the same name. You can rename a view and delete it. Renaming changes only the name: the filter, the sort, and any unsaved changes to them stay as they are. Deleting a view removes it for good. It also takes the view out of every routine and out of the list of every block. Before you delete the view, the app names the routines and the blocks that use it. When you delete the view you are looking at, the list shows every task again, as with no view chosen, and unsaved changes to that view are dropped. Deleting or renaming another view leaves the view you are looking at open.

A view can be deleted on another device while it is open here. The filter and sort changes that you made since you opened it are kept: the list shows every task with those changes applied, and you can save them as a new view. The app says that the view was deleted on another device.

```text
Views: "Errands", "Reading". "Errands" is open.

rename "Reading" to " Books "      -> "Books"; "Errands" stays open
rename "Books" to "Errands"        -> two views named "Errands"
rename "Books" to "   "            -> refused, it stays "Books"
delete the open "Errands"          -> every task shows; its unsaved changes are dropped
delete "Tidy", in the lists of the blocks Morning and Housework
  the app says: Morning and Housework use this view
  you confirm                      -> "Tidy" leaves both lists

On the phone, "Errands" is open with the unsaved filter Title contains "milk".
The laptop deletes "Errands".
-> the phone shows every task with Title contains "milk" applied, unsaved
-> saving it as "Milk run" makes a new view with that filter
```

A view that you made can have a limit: a number of tasks or a number of minutes. A limit is never a number of steps. The limit is at least 1, and it belongs to the view, not to the places that use the view. "All tasks" and the built-in views have no limit.

The limit counts for one run of the view, and each run gets the whole limit again. Two blocks on the same day can use the same view, and each of them gets the whole limit.

The limit works like a filter for a run. It counts only the tasks that a run can play now, as the table in routines.md says. A run starts these tasks in the order of the view's sort, until the limit is used up. With a limit of minutes, a run starts a task when the tasks before it leave at least some time. The last of these tasks can need more time than is left. The run stops it when the time of the view is up. A Done, Canceled, or Archived task does not count. A task with a due date after today counts only when its extra completions are on.

```text
Errands view, sorted by title: Buy milk 10 min, Call bank 5 min, Post letter 15 min, Return book 5 min

limit 2 tasks      -> Buy milk, Call bank
limit 20 minutes   -> Buy milk, Call bank, Post letter; a run stops Post letter after 5 min
limit 5 minutes    -> Buy milk; a run stops it after 5 min
no limit           -> all four

complete Buy milk with the limit of 2 tasks -> Call bank, Post letter
```

```text
Chores view, limit 15 minutes, on a Monday with two blocks that use it
Dust 10 min and Sweep 10 min, both due Monday; Vacuum 10 min, due Tuesday

08:00 morning block   -> Dust, then Sweep, which stops after 5 min
19:00 evening block   -> Sweep continues with 5 min to go; the view has the whole 15 min again
Tuesday               -> Vacuum
```

```text
Deep work view, limit 60 minutes: Write report (4 steps of 25 min), Plan week 10 min

the first run of the view   -> steps 1-2, then step 3, which stops after 10 min
the second run              -> step 3 continues for 15 min, step 4, then Plan week 10 min
```

The page of the view shows every task that matches the filter. Each task is in one part of the page:

- **Longer than the limit:** each task that needs more time than the whole limit of minutes, on any date, so that you can change it before a run.
- **Within the limit:** the tasks that a run can play now and that fit in the limit. The page takes them in the order of the sort, and stops at the first one that would go over the limit. The heading shows how much of the limit they use.
- **After the limit:** every other task that a run can play now. Done, Canceled, and Archived tasks are also here, however long they are.
- **Not due yet:** every other task with a due date after today. A task with extra completions on is never here, because each run can play it.

A task never counts as within the limit when it needs more time than the limit has left. A run can still start such a task, and the view then stops it. With a limit of minutes, each task shows its minutes and its due date. The count of the view, a routine, and a run use the tasks that a run starts.

```text
Errands view, limit 20 minutes:
  Within the limit   15 of 20 min   -> Buy milk 10 min, Call bank 5 min
  After the limit                   -> Post letter 15 min, Return book 5 min
  the count of the view             -> 3, because a run also starts Post letter

Deep work view, limit 60 minutes:
  Longer than the limit             -> Write report 1 h 40 min
  After the limit                   -> Plan week 10 min

Errands view, limit 2 tasks:
  Within the limit   2 of 2 tasks   -> Buy milk, Call bank
  After the limit                   -> Post letter, Return book

Chores view, limit 15 minutes, on Monday before the morning block:
  Within the limit   10 of 15 min   -> Dust 10 min
  After the limit                   -> Sweep 10 min
  Not due yet                       -> Vacuum 10 min
  the count of the view             -> 2
```

A search narrows each part. It changes neither the limit nor the time that the tasks within it use.

A step can be longer than the whole limit. It still plays, and one run of the view cannot finish it. A step that an earlier run stopped needs only the time that it has left. A step that runs in the background is never too long, because it does not use the minutes of the limit.

The page shows such a step below its task, with its time. It opens its step, and its "Split" button splits the step, as steps.md describes. A step with the same title as its task has no row of its own. The page can raise the limit to the time of the longest task under "Longer than the limit", in whole minutes. A search also narrows the tasks that this button counts.

```text
Kitchen care view, limit 10 minutes:
  Clean dishwasher: Empty filter 5 min, Run the cleaner 15 min, Wipe door 3 min
  Water herbs 5 min
  Mop 20 min

longer than the limit          -> Clean dishwasher 23 min, with its step Run the cleaner 15 min; Mop 20 min
after the limit                -> Water herbs, 5 min
a run of the view              -> Empty filter, then Run the cleaner, which stops after 5 min
raise the limit to 23 min      -> no task is longer than the limit
```

blocks.md describes how a run reaches a limit.

```text
Cleaning view, limit 1 task: Dust (repeats Tue), Vacuum (repeats Mon)

within the limit on Monday        -> Dust
a routine with the view, Monday   -> Vacuum plays
```

A task belongs to a routine when a run of that routine can reach it. It is an entry of the routine, or a task view in the routine matches it. A limit of that view changes nothing here, because the run can reach another task each day. A view whose own filter asks whether a task belongs to a routine counts too. Such a view never counts itself while it works out its own tasks.

```text
Morning routine: Make bed, Loose ends view
Loose ends view: tasks that do not belong to a routine
Tasks: Make bed, Fix lamp

Loose ends view                          -> Fix lamp, also while the view is in Morning routine
All tasks that belong to a routine       -> Make bed, Fix lamp
```

```text
Morning routine: Make bed, First view, Second view
First view: tasks that belong to a routine       Second view: tasks that belong to a routine
Tasks: Make bed, Fix lamp

First view    -> Make bed
Second view   -> Make bed
```

Run My Day has a built-in task view called "Recently Added". It cannot be deleted, renamed, or have its filter edited. It shows each task for 7 days, counting the day you added it, and the newest task comes first. A Done or Canceled task stays in it until its 7 days are over.

```text
10:15  during the Housework block you quick capture "Call the dentist", tagged "calls"
       -> "Call the dentist" is Ready and shows in Recently Added
14:00  the Admin block starts; its Calls view matches tasks tagged "calls"
       -> "Call the dentist" runs in the Admin block
rename Recently Added to "New"   -> refused
delete Recently Added            -> refused
```

```text
Day starts at 4:00.

Mon, December 21 at 10:15  you add "Call the dentist"  -> Recently Added: Call the dentist
Mon, December 21 at 11:00  you add "Buy milk"          -> Recently Added: Buy milk, Call the dentist
Mon, December 21 at 18:00  you complete "Buy milk"     -> Recently Added: Buy milk, Call the dentist
Sun, December 27                                       -> Recently Added: Buy milk, Call the dentist
Mon, December 28 at 3:00   your day is still Sunday    -> Recently Added: Buy milk, Call the dentist
Mon, December 28 at 4:00   your Monday starts          -> Recently Added: no tasks
```

Run My Day also has a built-in task view called "Skipped". It shows each task with a step that its last run did not finish. In the place of the due date, each task shows the reason. Like Recently Added, it cannot be deleted, renamed, or have its filter edited.

A step is not finished in three cases, and each one has its reason:

- You skip the step: "Skipped by you".
- The time of its view is up while the step plays: "The view's time was up".
- The block ends while the step plays: "The block ended".

A run that you stop yourself gives no reason, so the step that it was on does not count. A step that the run never reached does not count either. A step that you skip in the background counts.

Only the last run with the task counts. When any step of the task plays in a new run, the task leaves the view. In one run, a step that plays again counts only as it ended the last time. When a run ends while a task is in the background, the task stays. When it comes back after that, it plays in a new run, so it leaves the view. Each loop of a step, in each round of its groups, counts on its own. So when you skip one loop and finish the others, the task stays.

A task also leaves the view when you complete, cancel, or archive it. When you undo that, it comes back. The task stays when its due date moves, when you mark the skipped step Done while another step is open, and when you delete the skipped step from a task with other steps.

A task with several unfinished steps shows the newest reason. The task with the newest unfinished step comes first.

```text
"Clean the coffee machine" has one step of 15 min, and plays from a view with a limit of 10 min.

Mon 7:00   you skip "Water plants"           -> Skipped: Water plants
Mon 7:10   the view's 10 min are up          -> Skipped: Clean the coffee machine, Water plants
Mon 9:00   you complete "Water plants"       -> Skipped: Clean the coffee machine
Tue 7:00   "Clean the coffee machine" plays  -> Skipped: no tasks
```

"Skipped" is also a date field that every view can filter and sort by. Its value is the day on which you skipped the step, or on which the step stopped. It is empty for a task that the built-in view does not show.

A task created on the Tasks page with a view chosen takes a value that satisfies each filter condition of the view. A field keeps its default when the default already satisfies every condition on that field. Otherwise, it takes the first value from its conditions that satisfies all of them, in filter order. Each condition type offers these values:

- "is" offers the value it names.
- "is not" offers every other value, in the field's order.
- "is any of" offers its values in the order listed.
- "is none of" offers every value it leaves out, in the field's order.
- "is empty" offers no value.
- "is not empty" offers today for a date, and every value in the field's order otherwise.
- "before" a date offers today, then the day before that date.
- "on or before" a date offers today, then that date.
- "after" a date offers today, then the day after that date.
- "on or after" a date offers today, then that date.

The title is always what you type, so a title condition changes nothing. "Repeat is checked" gives a daily repeat, and a new task with no due date becomes due today. When no due date can satisfy the due conditions, the task gets no repeat. "Repeat is not checked" keeps no repeat.

When no offered value satisfies every condition on the field, the field keeps its default. A field that a new task cannot set, such as its estimate or the date it was created, also keeps its default. A new task can be Ready or Started, never Done or Canceled. You can change any value before you add the task.

```text
Today is Wednesday, December 16. A new task starts Ready, with no priority and no due date.

view filter                                   new task starts with
no view chosen                             -> Ready, no priority, no due date
status is Ready                            -> Ready
status is Started                          -> Started
status is not Ready                        -> Started
status is any of (Started, Ready)          -> Ready, the default
category is any of (Home, Work)            -> Home
tag is any of (Calls, Town)                -> Calls
status is none of (Ready)                  -> Started
status is none of (Ready, Started)         -> Ready; no value can satisfy it
status is Done                             -> Ready; a new task cannot be Done
status is empty                            -> Ready; a status is never empty
status is not Canceled, status is Started  -> Started
priority is High                           -> Ready, High
priority is not empty                      -> no priority, the default
due is December 24                         -> due December 24
due is empty                               -> no due date
due is not empty                           -> due December 16
due before Friday, December 18             -> due December 16
due before Monday, December 14             -> due December 13
due on or before Monday, December 14       -> due December 14
due after Friday, December 18              -> due December 19
due after Monday, December 14              -> due December 16
due on or after Friday, December 18        -> due December 18
due after December 18 and before December 19 -> no due date; no date can satisfy both
estimate greater than 30 min               -> no change; a new task's estimate is set by its step
title contains "milk"                      -> no change; the title is what you type
repeat is checked                          -> repeats daily, due December 16
repeat is checked, due is December 24      -> repeats daily, due December 24
repeat is checked, due is empty            -> no repeat, no due date; a repeat needs a due date
repeat is not checked                      -> no repeat, the default
status is Ready, you choose Started        -> Started
```

A sort is an ordered list of fields, and each field sorts ascending or descending. Each field appears at most once. Tasks that tie on every field keep the order they were created in, oldest first. Tasks with no due date come last when sorted by due date, in both directions. Example: sorting by status ascending, then title ascending, shows "call bank" and "Pay rent" (Ready), then "Book flight" (Started), then "Fix sink" (Done).

A view that you made can sort by Manual instead of by fields. Manual is then the view's only sort. "All tasks" and the built-in views do not offer Manual. A view becomes manual only when you choose Manual for it.

When you choose Manual, every task in the view gets a place at once, in the order on the screen. After that, only you change the order, by dragging a task to a new place. Each view has its own order, so a task can have a different place in each view. You can drag a task with any status that the view shows. You can drag only in a manual view, and not while a search hides part of it.

A task that joins a manual view later gets the next place at the end when it joins. Tasks that join at the same time are placed in the order they were created in, oldest first. A task keeps its place while it does not match the filter, and it returns to that place when it matches again.

```text
"Today" matches tasks due today. You choose Manual, and the screen shows Meditate, Stretch, Vitamins.

you drag Vitamins to the top      -> Vitamins, Meditate, Stretch
you complete Meditate, due daily  -> Vitamins, Stretch
Pay rent becomes due today        -> Vitamins, Stretch, Pay rent
the next day, all 4 are due       -> Vitamins, Meditate, Stretch, Pay rent
```

A task that you drag goes right below the task above it on the screen. A task that you drag to the top goes right above the first task on the screen.

```text
The order is Vitamins, Meditate, Stretch, Pay rent. Meditate does not match the filter today.

the screen shows                    Vitamins, Stretch, Pay rent
you drag Pay rent below Vitamins -> Vitamins, Pay rent, Stretch
Meditate matches again           -> Vitamins, Pay rent, Meditate, Stretch
```

A view keeps its manual order when you change it to another sort. When you choose Manual again and that order differs from the order on the screen, the app asks which one to use. A task without a place in the order you choose goes at the end.

```text
"Errands" has the manual order Pay rent, Buy milk, Call bank. You sort it by title.
You choose Manual again. The screen shows Buy milk, Call bank, Pay rent.

you use your last order  -> Pay rent, Buy milk, Call bank
you use this order       -> Buy milk, Call bank, Pay rent
you cancel               -> "Errands" stays sorted by title
```

Reset puts the filter, the sort, and the manual order of a view back to how they were when you opened it. Tasks that joined the view since then stay at the end.

```text
You open "Errands" with the order Pay rent, Buy milk.

you drag Buy milk to the top, and Fix sink joins  -> Buy milk, Pay rent, Fix sink
you reset the view                                -> Pay rent, Buy milk, Fix sink
```

When a manual view is deleted on another device while it is open here, the list keeps its order, and you cannot drag. Saving it as a new view keeps the manual order.

### Plan of a task view

A task view that you made has a plan. The plan shows whether the tasks of the view work together as a schedule: days with nothing, days with too much, and tasks that come up on the same day. "All tasks", the built-in views, a category, and a tag have no plan. The plan of a task view is not the plan view in plan-view.md, which shows the blocks ahead.

The plan has three spans. Week shows 7 days, starting today. Month shows 5 weeks, starting with the week of today. Year shows 12 months, starting with the month of today. You can move forward by one span at a time, and back as far as today.

A task comes up on its due date, and on each later date of its repeat, until the repeat ends. The plan expects that you complete each task on the day it comes up. A repeat by completion date counts on from that day, and an end after a number of times counts one completion for each date. A due time before the start of your day belongs to the day before. A Done, Canceled, or Archived task never comes up.

An overdue task comes up once, on today. After today, it comes up only on the later dates of its repeat. The plan shows it like every other task, and does not say that it is overdue.

The filter of the view is checked for each day as if that day were today. The tasks of a day are in the order of the view's sort. A task without a due date can be done on any day, so the plan lists it once, apart from the days, and no total counts it.

When you choose a day, you see its tasks, each with its time. When you choose a month in Year, you see each task of that month once. You see how many times it comes up, how long it takes each time, and how long it takes in the whole month. In both lists, the times add up to the total.

The total time of a day is the sum of the estimates of its tasks. The total time of a month is the sum of its days, starting today.

A limit of the view counts for each day on its own. A day shows the tasks that one run of the view starts on that day. A task without a due date also counts toward the limit of each day, in the order of the view's sort. So does a task with extra completions on, also on the days before its due date. A task that needs more time than the limit still shows, with its whole time.

```text
The view "Chores", sorted by title, has Dust 10 min every day, Mop 10 min every Friday, and Vacuum 10 min every Friday.

limit 1 task     -> Friday: Dust, 10 min
limit 15 min     -> Friday: Dust, Mop, 20 min
no limit         -> Friday: Dust, Mop, Vacuum, 30 min

add Clean closet, 10 min, no due date
limit 15 min     -> Friday: Dust, 10 min, because Clean closet comes first in the sort
```

```text
Today is Wednesday, December 23. The view "Cleaning" has these tasks:

Vacuum the living room    20 min  every Monday and Friday     due December 25
Dust the shelves          10 min  every Wednesday             due December 23
Mop the kitchen floor     15 min  every 2 weeks on Tuesday    due December 22, overdue
Clean the bathroom        25 min  every 2 weeks on Thursday   due December 31
Wash the windows          45 min  every 3 weeks on Saturday   due December 26
Clean the oven            40 min  every 4 weeks on Saturday   due January 16
Change the water filter   15 min  every year on January 16    due January 16
Sort the cleaning closet  45 min  no due date

Wed, December 23  -> Dust the shelves, Mop the kitchen floor: 25 min
Thu, December 24  -> no tasks
Fri, December 25  -> Vacuum the living room: 20 min
Tue, January 5    -> Mop the kitchen floor: 15 min
Sat, January 16   -> Wash the windows, Clean the oven, Change the water filter: 1 h 40 min
December          -> 2 h 25 min, starting today
January           -> 6 h 40 min; Vacuum the living room comes up 9 times, 20 min each, and takes 3 h of it
any day           -> Sort the cleaning closet
```

The plan opens the span that fits how most of the repeating tasks repeat. A task that comes up again within 7 days counts for Week, within 35 days for Month, and later for Year. The time from its due date to the next date of its repeat decides. The span with the most tasks opens. When two spans have equally many, the longer one opens, because a short span hides a longer cycle. Month opens when no task repeats.

```text
"Cleaning": 2 tasks for Week, 4 for Month, 1 for Year  -> Month opens
1 weekly task and 1 yearly task                        -> Year opens
3 daily tasks and 1 monthly task                       -> Week opens
only tasks that do not repeat                          -> Month opens
```

```text
Today is Friday, December 18.

every Monday, Wednesday, and Friday, overdue since December 14  -> December 18, 21, 23, 25, ...
every 3 days after completion, due December 18                  -> December 18, 21, 24, 27, ...
every day, ends after 3 times, 1 done, due December 18          -> December 18, 19
every day, ends on December 20, due December 18                 -> December 18, 19, 20
once, due December 21                                           -> December 21
a view with the filter "due is today"                           -> each day has the tasks that are due on it
```

## Task

A task title must contain text. The app trims leading and trailing whitespace using the ECMAScript whitespace and line terminator set. The database requires titles to be stored in that trimmed form.

A task has an ordered list of steps, with at least one step. A new task gets one step with the same title as the task. A task's estimate is the sum of its steps' estimates.

A task can have a due date, with an optional due time. A due time is a clock time: "due Friday 02:00" means 02:00 on calendar Friday. A due date without a time lasts until your day ends: with the day starting at 4:00, "due Friday" ends at 4:00 on Saturday. A "day starts at" setting, 4:00 by default, sets which date counts as today for every day rule, such as due today and repeats. Every day rule uses the time zone stored in your settings. The time zone setting is Automatic by default. With Automatic, the time zone follows the device you are using. You can choose a fixed time zone instead. A fixed time zone does not change when you travel. When your account has no stored settings, the app stores the defaults with your device's time zone. You can choose UTC from the time zone list. A device that reports UTC, or another name for it such as GMT, stores UTC. A device time zone that is not in the time zone list stores nothing. Until a time zone is stored, a device whose time zone is a fixed offset, such as Etc/GMT+11, uses that offset for every day rule. Any other such device uses UTC.

```text
Day starts at 4:00. It is 1:00 on calendar Friday, and you are still up from Thursday.

"due Thu"         (no time)  -> still due today; your Thursday ends at 4:00
"due Fri"         (no time)  -> due tomorrow, your Friday
"due Fri 02:00"   (time)     -> due in 1 hour, by the clock
```

You can type a due time in a short form. One or two digits are an hour, and three or four digits are an hour and minutes. The colon is optional. After the digits, you can type "a", "am", "p", or "pm", in upper or lower case. With one of them, the hour is from 1 to 12. Without one, the time is on the 24-hour clock, and the hour is from 0 to 23. The short form becomes the full time when you leave the field, press Enter, press "Set date", or open the clock. Text that is not a time stays as you typed it, and the app refuses to save it.

```text
you type                             you see
930, 0930, 9:30                   -> 09:30
130                               -> 01:30; for 13:30, you type 130p or 1330
134p, 134pm, 1:34p, 1:34 PM       -> 13:34
8, 8a, 8 AM                       -> 08:00
12a                               -> 00:00
12p                               -> 12:00
2570, 24, 960, 13p, 0a, lunch     -> refused; the text stays
```

The words "Today" and "Tomorrow" for a due date follow your day too, so they change when your day starts, not at midnight. Where you add or edit a task, they name their date. A task in a list or in a routine shows only the word. There, a due time before "day starts at" shows its weekday instead of the word, because "Tomorrow 02:00" could be only an hour away.

```text
Day starts at 4:00. It is 1:00 on calendar Friday, December 25, so your day is still Thursday.

due date                    in a list        when you add or edit the task
Thu, December 24            Today            Today (Thu 24th)
Thu, December 24 at 01:00   Thu 01:00        Today (Thu 24th) 01:00
Fri, December 25            Tomorrow         Tomorrow (Fri 25th)
Fri, December 25 at 02:00   Fri 02:00        Tomorrow (Fri 25th) 02:00
Fri, December 25 at 04:00   Tomorrow 04:00   Tomorrow (Fri 25th) 04:00

At 4:00 your Friday starts.
Fri, December 25            Today            Today (Fri 25th)
```

Every calendar where you choose a date lets you go to any month. You choose a year, and then you choose a month of that year. The list of years has the year that the calendar shows, the 5 years before it, and the 5 years after it. The calendar goes to another month only after you choose the month. The chosen date stays the same until you choose a day. This works the same way for a due date, for the end date of a repeat, and for the dates of a repeat by specific dates.

```text
The due date is April 10, 2025, and the calendar shows April 2025.

you open the list of years   -> 2020 to 2030
you choose 2027              -> the months of 2027; the calendar still shows April 2025
you choose June              -> the calendar shows June 2027; the due date is still April 10, 2025
you open the list again      -> 2022 to 2032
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

A due time has a "Time zone" setting. Each task chooses "Automatic", which is the default, or a time zone from the time zone list. With "Automatic", a due time follows the time zone in your settings, so it keeps its clock time when that time zone changes. With a chosen time zone, the due time is that clock time in that time zone, so it stays the same moment wherever you are.

Only a due time can have a time zone. A due date with no due time always stays a plain date. It lasts until your day ends in the time zone in your settings, wherever the due date was set. Removing the due time also removes its time zone, and a due time that you add later starts with "Automatic".

A list, a routine, and the due date of a task show the date and time in the time zone in your settings. Where you edit the due date, the date and time are in the task's own time zone, with the time in your time zone next to them. Changing the time zone of a task leaves its date and clock time as they are.

```text
Time zone New York. Both tasks are due Tuesday, December 22 at 9:00.
"Call the bank" has the time zone "Automatic".
"Call the New York office" has the time zone New York.
You fly to London, and the time zone changes to London.

"Call the bank"             -> due Tuesday 9:00 London time
"Call the New York office"  -> due Tuesday 14:00 London time, which is 9:00 in New York

In London, you change the time of "Call the New York office" to 10:00.
-> due 10:00 in New York, which is 15:00 London time

In London, you change its time zone to "Automatic".
-> the time stays 10:00, so it is due 10:00 London time

"File tax form", due April 15 with no due time, added in New York.
You fly to London on April 14.
-> due until 04:00 April 16 London time; a date with no due time has no time zone
```

Due today and overdue compare the moment of a due time with your day, in the time zone in your settings. Task view filters and the sort by due date use the date that moment falls on in the time zone in your settings, so a filter agrees with due today. The date choices in the menu of a task mean your days too: "Tomorrow" makes the task due tomorrow in the time zone in your settings. Moving a due date counts as postponing it when it moves from your today or earlier to a later day of yours.

```text
Time zone New York. "Call Tokyo office" is due Wednesday, December 23 at 1:00,
with the time zone Tokyo. In New York, that moment is Tuesday, December 22 at 11:00.

on Tuesday                   -> due today
filter "due is December 22"  -> matches "Call Tokyo office"
filter "due is December 23"  -> does not match
sort by due date             -> sorts as due December 22
"Tomorrow" in its menu       -> due December 24 at 1:00 in Tokyo, which is December 23 at 11:00 in New York
```

The TickTick import uses "Automatic", so every imported task keeps its clock time.

A recurring task is one task with a due date that moves forward each time you complete it. A missed recurring task stays overdue until you complete it or move its due date yourself, unless it has "Skip it" or "Move it to the next day".

A recurring task's repeat follows TickTick's repeat model. The one difference is the day start: every repeat counts dates by your days, which start at "day starts at". The [task settings guide](task-settings-guide.md) explains each setting with examples.

A repeat has one of three types:

- **By due dates:** a calendar pattern, counted from the due date.
- **By completion date:** N days, weeks, months, or years after you complete the task.
- **By specific dates:** a list of dates you choose.

A calendar pattern has one of four shapes:

- **Daily:** every N days. A daily pattern can skip weekends: a date that falls on a Saturday or a Sunday is dropped, and the pattern keeps counting from it.
- **Weekly:** every N weeks, on one or more chosen days of the week.
- **Monthly:** every N months, on the due date's day of the month, on the due date's weekday position, such as the 2nd Tuesday or the last Thursday, or on the last day of the month.
- **Yearly:** every N years, on the due date's month and day.

The monthly and yearly shapes take their day from the due date, so a repeat never asks for a day that the month does not have. A day of the month skips each month without that day, such as the 31st in April. February 29 skips the years without it.

The presets fill in a pattern from the due date: daily, weekly on the due date's day of the week, every weekday from Monday to Friday, monthly on the due date's day of the month, and yearly on the due date's month and day.

An occurrence is one date that a repeat falls on. The due date is always the first occurrence: each pattern counts from the due date the task has now.

Completing a recurring task keeps the same task: no copy is made, its steps go back to Ready, and the completion is recorded in its History. Completing a recurring task moves its due date:

- **By due dates:** to the next occurrence after the old due date, even when that date has passed. A task completed late stays overdue until it catches up.
- **By completion date:** N days, weeks, months, or years after the day you complete the task.
- **By specific dates:** to the next listed date after the old due date.

A move to the next due date keeps the due time and its time zone: each next due date has the same clock time in that time zone. By due dates and by specific dates, a repeat counts its dates in the time zone of the task. By completion date, it counts from your day, and the next due date falls on that day of yours. A repeat by completion date in months ends on the last day of a month that is too short: completing on January 31 with 1 month after gives February 28, or February 29 in a leap year. A repeat by completion date in years that lands on February 29 in a year without one comes due on February 28: completing on February 29, 2028 with 1 year after gives February 28, 2029.

```text
"Standup call", daily at 9:00, with the time zone New York.
You are in London, and the time zone in your settings is London.

each day                      -> due 14:00 London time, 9:00 in New York
March 14 to March 27, 2027    -> due 13:00 London time; the US changes clocks 2 weeks before the UK

Time zone New York. "Water the plants of the Tokyo office", 7 days after you complete it,
is due 1:00 with the time zone Tokyo. You complete it on Tuesday, December 22.
-> due December 30 at 1:00 in Tokyo, which is Tuesday, December 29 at 11:00 in New York
```

Moving the due date moves only this due date; the chosen days and the gap count on from the new due date.

A repeat must be able to come due at all. A repeat that has no date it can fall on is refused: every 12 months on the 31st cannot start from April 30, because April has no 31st.

An edit that leaves no due date after the current one is allowed, and the current due date becomes the last one. This covers a moved due date, a changed repeat, and a chosen end: a daily task due December 16 that ends December 17 can move to December 17. Completing the task on its last due date completes it for good.

A repeat by due dates or by completion date ends never, on a date, or after a number of times. An end on a date allows no due date after that date. An end date before the due date is refused. When a repeat has no next due date, completing the task completes it for good and removes its repeat.

An end after a number of times keeps the number as you set it, and counts the completions of the task's repeat. Only a completion counts. A date the task moves past without a completion, such as with "Next date", and a skip use up nothing. The repeat ends when the completions reach the number. The task shows the number with its progress, such as "3 times · 1 done, 2 left". Changing the number keeps the completions: after 1 completion, changing 3 to 10 shows "10 times · 1 done, 9 left". The number must be more than the completions so far, and the smallest number is 1. Changing the repeat's pattern keeps the completions: after 1 completion of 10, changing daily to weekly shows "10 times · 1 done, 9 left". Removing the repeat and adding a new one starts over with no completions. Undoing the removal brings the repeat back with its completions. Changing the end to Endless also drops the completions, so choosing a number of times again starts at 0 done. Undoing a completion takes it back, so completing, undoing, and completing again counts 1 completion, dated at the second.

```text
"Antibiotics", daily, ends after 3 times, due Dec 16

Dec 16  completed               -> due Dec 17, 3 times · 1 done, 2 left
        number changed to 10    -> 10 times · 1 done, 9 left
        number changed to 1     -> refused: 1 completion is already done
        changed to weekly       -> 10 times · 1 done, 9 left
        end changed to Endless, then to 10 times -> 10 times · 0 done, 10 left

"Antibiotics", daily, ends after 3 times, with 1 done

        repeat removed, then removal undone -> 3 times · 1 done, 2 left
        end changed to Endless, then to 3 times, then repeat removed, then removal undone -> 3 times · 0 done, 3 left
        repeat removed, then daily, ends after 3 times added -> 3 times · 0 done, 3 left

"Vitamins", daily, ends after 3 times, due Dec 16

Dec 16  completed, then undone, then completed again  -> 3 times · 1 done, 2 left
```

Canceling a recurring task keeps its repeat. The task stays Canceled, does not come back while it is Canceled, and its due date does not move. Changing the status back to one that is not Done or Canceled keeps the repeat working.

A repeat needs a due date. A recurring task's due date is removed only together with its repeat, on purpose.

Choosing a repeat for a task with no due date makes the task due today, so the repeat starts today. A due date that is already set stays as it is. Clearing the due date afterward removes the repeat again.

```text
"Water plants", no due date, today is Thursday, Dec 17
  you choose weekly          -> due Dec 17, repeats weekly on Thursday
  you clear the due date     -> no due date, no repeat

"Pay rent", due Dec 24, today is Thursday, Dec 17
  you choose monthly         -> due Dec 24, repeats monthly on the 24th
```

A task with a due date has one setting for a missed due date. Its name and its choices depend on the repeat:

| Task                       | Setting         | Choices, with the default first          |
| -------------------------- | --------------- | ---------------------------------------- |
| Repeats by due dates       | If you miss one | Keep them all, Keep just one, Skip it    |
| Repeats by specific dates  | If you miss one | Keep them all, Skip it                   |
| Repeats by completion date | If you miss it  | Keep it overdue, Move it to the next day |
| One-time                   | If you miss it  | Keep it overdue, Move it to the next day |

A task without a due date has no such setting. When you change the repeat, the setting changes to the closest choice of the new kind. "Skip it" and "Move it to the next day" become each other. "Keep them all" and "Keep it overdue" become each other. "Keep just one" becomes "Keep it overdue", or "Keep them all" for a repeat by specific dates. It comes back when you return to a repeat by due dates before you set the date, unless you chose something else in between.

**Keep them all** moves the due date to the next occurrence after the old due date, so every missed one stays due. **Keep just one** moves it to the next occurrence after today, so one stays due, however many you missed. Both decide where the due date moves after a late completion. A completion on or before the due date moves it to the next occurrence after the due date with either choice.

```text
"Push-ups", weekly on Monday, Wednesday, and Friday, due Monday, completed on Friday

Keep them all  -> due Wednesday, still overdue
Keep just one  -> due next Monday
```

**Keep it overdue** leaves the due date where it is until you complete the task.

With **Skip it** or **Move it to the next day**, a task is never overdue. When its date passes without a completion, the task moves on:

- **Move it to the next day:** a one-time task, or a task that repeats by completion date, moves to the next day. It keeps its due time, its done steps, and its status, so it stays due today until it is done.
- **Skip it:** a task that repeats by due dates or by specific dates moves to its next date on or after today, and starts fresh: its steps go back to Ready, and a Started task goes back to Ready.
- When the repeat has no next date, because its end date or its last specific date has passed, the task becomes Canceled. It keeps the last date it reached, and its repeat stays as set.

Moving past a date is not a completion, so it never uses up an end after a number of times. A Done or Canceled task does not move. The current due date is worked out from the saved due date, the repeat, and today whenever the task is read, so no job runs when the day ends.

```text
"Stretch", Skip it, weekly on Monday, Wednesday, and Friday, due Monday, Started, 1 of 3 steps done

Tuesday   -> due Wednesday, Ready, 0 of 3 steps done
Thursday  -> due Friday, Ready, 0 of 3 steps done

"Call the bank", Move it to the next day, one-time, due Monday 18:00, Started, 1 of 2 steps done

Tuesday   -> due Tuesday 18:00, Started, 1 of 2 steps done

"Watch the lecture", Skip it, by specific dates Dec 16 and Dec 18, due Dec 16

Dec 19    -> Canceled, due Dec 18, still by specific dates Dec 16 and Dec 18
```

A task has an "extra completions" setting, off by default. It is separate from the due date and the repeat. A task with extra completions on plays in every run that reaches it, whatever started the run, and whether or not the task is due. A completion while the task is not due is an extra completion. A completion on the due date or later is a normal completion. A task without a due date is never due, so each of its completions is an extra completion. An extra completion is recorded in the activity log. It does not move the due date, change the postpone count, or count toward "ends after N times". After an extra completion, the task and its steps go back to Ready. To finish such a task for good, turn the setting off first. A Done, Canceled, or Archived task does not play, even with extra completions on.

Complete a task early while the device is offline, with extra completions on. The completion stays an extra completion, also when the device connects after the due date.

```text
"Meditate", repeats daily, ends after 30 times, due Dec 18, extra completions on
Morning routine: Meditate      Evening routine: Meditate, Stretch

Dec 18 07:00  Morning routine: Meditate plays; you complete it
              -> due Dec 19, 30 times · 1 done, 29 left, postpone count 0
Dec 18 19:00  you start the Evening routine yourself; Meditate plays, though it is not due
Dec 18 19:20  you complete it -> extra completion, recorded in the activity log
              -> still due Dec 19, 30 times · 1 done, 29 left, postpone count 0

"Stretch", repeats daily, due Dec 19, extra completions off
Dec 18 19:00  Evening routine -> Stretch does not play

"Read a book", no due date, extra completions on
Dec 18 21:00  you complete it -> extra completion; Read a book is Ready again
```

A task has one status. There are five fixed statuses, in this order: Ready, Started, Done, Canceled, and Archived. Statuses cannot be added, renamed, or removed. Task view filters can match one or more statuses.

Done and Canceled are terminal statuses. A task with a terminal status cannot be edited, except its status. Its title, priority, category, tags, due date, repeat, steps, and comments stay as they are until its status changes to one that is not terminal. A Done task changes back by undoing its completion, or by changing its status to any other status, Canceled included, which resets its steps to Ready, as in steps.md. Setting one of its done steps to Ready also opens it again, and its other steps keep their progress. Archiving a task with a terminal status stays possible, because archiving changes only its status. An archived Done task keeps its steps and their time spent, and undoing the archive brings back the Done task. Restoring an archived Done task to any status other than Done resets its steps to Ready, the same as leaving Done.

A task with a terminal status, or an archived task, is never due or overdue. It keeps its due date.

```text
"Pay rent" is due Monday.

Tue  still Ready            -> overdue
     status set to Canceled -> not overdue, due date still Monday
     status set to Ready    -> overdue
```

```text
"Pay rent", Done
  you rename it "Pay March rent"  -> refused, it stays "Pay rent"
  you undo its completion         -> Ready
  you rename it "Pay March rent"  -> saved

"Call the bank", Canceled
  you set its due date to Friday  -> refused, it keeps no due date
  you set its status to Ready     -> saved
  you set its due date to Friday  -> saved
```

Every new task starts with the Ready status and can run right away. This includes a task created by quick add, by quick capture, by an import, or by an AI tool. A task created on the Tasks page with a view chosen follows the view's filter, as the task view section describes. You can quick capture a task from any screen. When you quick add or quick capture a task, you can choose another status before you add it.

Example: during the Morning routine you add the task "Call the dentist" by quick capture. "Call the dentist" gets the Ready status. The routine keeps going while you capture.

You can add several items in a row. You type a name and press Enter. The app adds the item, and the window stays open with an empty field. You then type the next name. The "Add" button does the same for a task, a routine, a block, a step, and a step group. For a playlist, a category, and a tag, the button adds the item and closes the window. You can always close the window with the X, or press outside it. The X also drops the name that you typed. When you press outside, the app keeps a name that you typed for a task, a routine, a block, a step, or a step group. This works the same in the windows that add tasks, routines, steps, step groups, playlists, categories, and tags. The next item starts without the values that you chose for the item before. For example, you add the step "Work" with a length of 20 seconds, and the next step starts at 5 minutes again. When you press "Add and open", the window closes, and you see the page of the new item.

The + button opens a window where you choose Task, Routine, or Block. On Home and on the Blocks page, Block is already chosen. On the Routines page, Routine is already chosen. On every other page, Task is already chosen. The page of one task is different: you choose a step, a step group, or a task there, and Step is already chosen.

You add one or more items with the + button, and then you close the window. The app opens the list with the last item that you added. The list scrolls to that item and highlights it for 5 seconds. A search in that list is cleared. When you added nothing, you stay on the same page. You also stay when the last thing that you added is a step or a step group. When a routine runs, it keeps running while you see the list.

When the last item is a task, the Tasks page decides where you see it. When the task matches the open view, the view stays open, and you see the task there. Otherwise the page changes to "All tasks". A filter that you did not save stays, also when it hides the new task.

```text
The view "Due today" is open
  you add "Water the herbs" for today        -> "Due today" stays open, with "Water the herbs" highlighted
  you add "Pack for the trip" for tomorrow   -> "All tasks" opens, with "Pack for the trip" highlighted

"All tasks" is open, with an unsaved filter for titles that contain "call"
  you add "Call the plumber"                 -> the filter stays, and "Call the plumber" is highlighted
  you add "Buy oat milk"                     -> the filter stays, and you do not see "Buy oat milk"
```

When you choose the tags of a task, you can add a new tag there too. You type its name and press Create. The app adds the tag to the task, and the list of tags stays open with an empty search field.

Steps stay in the order that you type them. When you choose a place for a new step, the next step goes right below it. When a new step would make the task longer than 24 hours, the app does not add the step. The window stays open with the name that you typed, and it says why. The window also says why when the app cannot save the task after it added the step.

```text
Steps: Work, Set break
You choose the place below Work
  you type Rest, and press Enter     -> Work, Rest, Set break
  you type Stretch, and press Enter  -> Work, Rest, Stretch, Set break
```

Nothing about a task is ever deleted. Archiving a task gives it the Archived status, and its title, steps, notes, comments, and history stay. Choosing another status restores it. An archive can be undone right away. An archived task cannot be edited, except its status, the same as a Done task. Archiving a task that another task's unlock condition points at is refused, as in conditions.md. Archived tasks are hidden from All tasks and from task views unless a status condition anywhere in the filter names the Archived status. A status condition names Archived only when it asks for Archived, as "is Archived" or "is any of" a list with Archived. A condition that matches an archived task by its ID does not show it. An archived task stays in every routine that holds it, and a run passes it over, as in routines.md.

The built-in Archived view shows only archived tasks. Like All tasks, it cannot be deleted, renamed, or have its filter edited.

```text
"Prep slides" is Ready. "Old report" is Archived.

All tasks                            -> Prep slides
Archived view                        -> Old report
no conditions                        -> Prep slides
status is any of (Ready, Archived)   -> Prep slides, Old report
ID in ["Old report"]                 -> no tasks; no status condition names Archived

you set "Old report" to Ready        -> All tasks shows Prep slides, Old report
```

A task has one priority from a fixed set: no priority, low, medium, high, or urgent. A new task has no priority, unless you choose one when you quick add it.

A task has at most one category and any number of tags. Categories have an order you set. Tags have an order you set. Tags can nest up to three levels deep. A filter on a parent tag also matches tasks tagged with any tag nested under it.

```text
Home
+-- Garden
|   +-- Watering      "Water plants" is tagged Home/Garden/Watering
+-- Kitchen

filter on "Home"   -> matches "Water plants"
filter on "Garden" -> matches "Water plants"
```

A category or a tag has a name and one of 20 colors. A new one gets a random color, which you can change. A name must contain text, and the app trims it the same way as a task title. Upper and lower case count as the same name. Two categories cannot have the same name. Two tags can have the same name when they are nested in different tags. A new name, a rename, or a move that would put two tags with the same name in the same place is refused. A move that would nest a tag more than three levels deep, or inside itself, is refused too. A tag moves together with the tags nested under it.

```text
Work                 Home
+-- Planning         +-- Garden
                         +-- Watering

add "Planning" under Home          -> added; Work/Planning and Home/Planning are two tags
add " planning " under Work        -> refused, Work/Planning exists
move Home/Planning into Work       -> refused, Work/Planning exists
move Home into Work                -> refused, Watering would be on the fourth level
move Garden to the first level     -> Garden/Watering moves with it
```

Deleting a tag removes it from every task, and the tags nested in it move up one level into its place. Deleting a category leaves its tasks without a category. The app asks before it deletes one, and says how many tasks change. This also changes Done, Canceled, and Archived tasks, which cannot be edited in any other way.

When a deletion or a change from another device puts two tags with the same name in the same place, they become one tag. Every task that had either one has the single tag, and the tags nested in either one are nested in it. The older tag keeps its color and its place. Two categories with the same name become one in the same way.

```text
Home                 "Water plants" is tagged Home/Garden and Home/Garden/Watering
+-- Garden           "Fix gate" is tagged Home/Watering
|   +-- Watering
+-- Watering

delete Garden  -> Home/Garden/Watering moves up and joins Home/Watering
               -> "Water plants" is tagged Home/Watering, "Fix gate" is tagged Home/Watering
```

A filter can match the category or the tags of a task with "is any of", "is none of", "is empty", and "is not empty". When you delete a tag or a category, it is removed from each condition that lists it. A condition that listed only that one is removed, and so is a group that is left with no conditions.

```text
"Errands" matches all of (tag is any of (Calls, Town), status is Ready)

delete Calls  -> tag is any of (Town), status is Ready
delete Town   -> status is Ready
```

A task has notes: one Markdown text with the current facts. Notes can have headers, links, and embedded images. A task also has comments: a dated log of Markdown entries, each of which can have headers, links, and embedded images, like notes. You can add, edit, or delete a comment. The activity log records each comment add, and each comment edit and deletion with the old text. Each comment event records its task.

A single line break in notes or a comment starts a new line. This also works inside a header, a list item, and a quote. Inside inline code, a line break shows as a space. A line right below a list item, without a mark of its own, belongs to that item. An empty line starts a new paragraph, with more space above it than a new line has. A line break next to an image adds no empty line. This changes only how the app shows the text, never the Markdown.

```text
The notes on "Fix sink":
  Turn off the water.
  Put a bucket under the pipe.

  Call the plumber if it still drips.
  - Washer
  the small one
  - Wrench

you open the task  -> "Turn off the water." and "Put a bucket under the pipe." are two lines of one paragraph
                   -> "Call the plumber if it still drips." is a new paragraph
                   -> "Washer" and "the small one" are two lines of one list item, and "Wrench" is the next item
```

Every header in notes and comments can collapse. A collapsed header hides everything up to the next header of the same or a higher level, so it also hides the smaller headers under it. Text above the first header always shows. A header inside a list item or a quote hides only the text inside that item or quote. A header with nothing under it does not collapse. HTML in notes and comments, such as the `details` and `summary` tags, shows as plain text.

Every header is expanded when you open the task. A header that you collapse stays collapsed while you move between the task's pages, until you leave the task. Editing the notes or a comment shows its whole text. When you stop editing, every header of that text is expanded, and the page shows the place where you finished editing. Adding an image also expands every header of the text. A header that arrives from another device is expanded. You can collapse or expand every header of the notes at once, and every header of the comments at once. Collapsing and expanding also work on a Done, Canceled, or Archived task. They never change the Markdown, so they are not recorded and cannot be undone.

```text
The notes on "Fix sink":
  Turn off the water first.
  ## Parts
  Washer
  ### Old part numbers
  WX-12
  ## Did not work
  Tape around the pipe.

you open the task                    -> all of the text shows
you collapse Parts                   -> Turn off the water first., Parts, Did not work, Tape around the pipe.
you type "Glue did not hold." at the
end, and stop editing                -> all of the text shows, and the page shows "Glue did not hold."
you collapse every header            -> Turn off the water first., Parts, Did not work
you leave the task and open it again -> all of the text shows
```

An image in notes or a comment belongs to its task. An image is a JPEG or PNG file of at most 20 MB. Only the task's owner can see its images. A Done, Canceled, or Archived task shows its images, and no image can be added to it. Removing an image from the text keeps the image, so undo, redo, and an old comment text in the activity log still show it.

```text
"Fix the bike light" has the image "bike-light" in its notes.

you remove the image line from the notes   -> the notes no longer show it; the image is kept
you undo                                   -> the notes show "bike-light" again
you set the status to Done                 -> "bike-light" still shows; no image can be added
you archive the task                       -> "bike-light" still shows; no image can be added
another user opens the image's address     -> not found
you add a 25 MB photo                      -> refused, larger than 20 MB
```

A task's postpone count is the number of times you postponed it since you last completed it. The postpone count is a field on the task. You postpone a task when it is due today or overdue and you move its due date to a day after today. A move that leaves the task due today or overdue does not count. A move of a task that is due later does not count. When two devices move the task to the same day, that counts once. Removing the due date does not count, and it keeps the count. A task that moves on by itself, with "Skip it" or "Move it to the next day", does not count. A completion sets the count back to 0. Undoing a move or a completion brings back the count from before it.

```text
"Pay rent", due Dec 16, today is Dec 16

Dec 16  you move it to Dec 17   -> postpone count 1
Dec 16  you move it to Dec 20   -> postpone count 1, because it was not due that day
Dec 20  you move it to Dec 21   -> postpone count 2
Dec 21  you complete it         -> postpone count 0
```

"Next date" moves a recurring task to its next due date without a completion. The task gets the same due date that completing it would give, so the "If you miss one" setting decides. A repeat by completion date counts from today. The steps go back to Ready with no finished loops, and a Started task goes back to Ready. "Next date" does not change when the task was last completed, and it uses up nothing of "ends after N times". A repeat with no next due date has no "Next date".

```text
"Push-ups", weekly on Monday, Wednesday, and Friday, due Monday, today is Friday, 1 of 3 steps done

Next date, Keep them all  -> due Wednesday, still overdue, 0 of 3 steps done, postpone count 0
Next date, Keep just one  -> due next Monday, 0 of 3 steps done, postpone count 1

"Watch the lecture", by specific dates Dec 16 and Dec 18, due Dec 18
                         -> it has no Next date
```

The Tasks page has its own Undo and Redo. They cover each split of a step there, and the changes that you make there to a held task: each move of its due date, a removed date, and an archive. Undo reverses the latest change first, and there is no time limit. Opening a task and coming back keeps them. Leaving for another page, such as Routines, or a reload forgets them, the same as leaving an editor. Redo makes the latest undone change again. A new change clears what Redo could make again. When a change can no longer be undone, because the task changed elsewhere, the page says so, and the next Undo reverses the change before it.

```text
"Pay rent" and "Fix sink" are due Dec 16, today is Dec 16

you move "Pay rent" to Dec 17   -> due Dec 17, postpone count 1
you archive "Fix sink"          -> Archived
you undo                        -> "Fix sink" is Ready again
you undo                        -> "Pay rent" is due Dec 16, postpone count 0
you redo                        -> "Pay rent" is due Dec 17, postpone count 1
you move "Fix sink" to Dec 18   -> due Dec 18; Redo has nothing to make again
```

Undo of a split puts the old step back with its name and its length, and it removes the other new steps. When one of the new steps changed after the split, such as a new name or a finished loop, the split can no longer be undone. Redo is your newest change, so it splits the old step again, even when the step got another name or length after the Undo. The next Undo then brings back that newer name and length. When the old step was deleted, the page says so.

```text
Kitchen care view, limit 10 minutes: Clean dishwasher, with its step Run the cleaner 15 min

you split the step                       -> Run the cleaner 1, 8 min; Run the cleaner 2, 7 min
you undo                                 -> Run the cleaner, 15 min
you redo                                 -> Run the cleaner 1, 8 min; Run the cleaner 2, 7 min
"Run the cleaner 2" is done elsewhere
you undo                                 -> the page says that it cannot be undone
```

```text
you split "Run the cleaner", and undo it
you rename the step to "Run the strong cleaner"
you redo                                 -> Run the cleaner 1, 8 min; Run the cleaner 2, 7 min
you undo                                 -> Run the strong cleaner, 15 min
```

Skipping a task exists only during a run, and it means "not now", for every task, one-time or recurring. A skip changes nothing on the task: its due date and its postpone count stay the same, and a task without a due date stays without one.

```text
"Fix sink" (one-time, no due date), in the morning routine

Mon  you skip it  -> still no due date
Tue  it plays again

"Water plants", repeats Mon, Wed, Fri, due Mon

Mon  you skip it  -> still due Mon
Tue  overdue; it plays again
```

A block that ends before reaching a task changes nothing on it either: the task stays due. A task that block events keep ending before is unscheduled as Overbooked.

Tasks have no subtasks.
