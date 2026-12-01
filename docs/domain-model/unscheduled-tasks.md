# Unscheduled tasks

A session is unscheduled when no block's routine contains its progression. This is the only check for a session, because a session has no due date. A progression with its rotation on a rest day is never checked, because no session is due.

A task is unscheduled when no block event before its due date is calculated to reach it. It is unscheduled in any of three ways:

- **No block:** no block's task view filter matches it, and no block's routine contains it.
- **Not on the calendar:** a block could reach it, but no event for that block comes before its due date.
- **Overbooked:** block events before its due date could reach it, but the work ahead of it fills those events before it is reached.

The unscheduled window is a setting in your app settings: 7 days by default, at least 2 days, at most the calendar read window. Run My Day checks all three for each task that is overdue or due within the unscheduled window. It checks a task without a due date only for no block. It checks a task due later than that once its due date comes within the window. For an overdue task, "before its due date" means within the unscheduled window. For a task with a start date, or a task in a project with a start date, only block events between the start date and the due date count. Run My Day does not check a locked task until it unlocks. It never checks a task with the Backlog status.

```text
unscheduled window 7 days; today: Nov 1      Nov 8 (+7 days)
|--------------------------------|
  Renew tag, due Nov 4    -> checked: a block must reach it by Nov 4
  Pay rent, due Nov 20    -> not yet; checked from Nov 13
  Overdue: Call Joe       -> checked: a block must reach it by Nov 8
  Fix sink, no due date   -> checked for "No block" only
```

