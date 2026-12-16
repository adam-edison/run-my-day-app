# Project

A project is an ordered list of one-time tasks. A project never contains a recurring task. The depth is always project, then task, then step. A task belongs to at most one project, and adding it to another project moves it there. Deleting a project deletes its tasks.

A project has an order setting: in order, the default, or any order. In order, a project's tasks run in their set order, and a task can run only when every earlier task in the project is complete. Run My Day reads this from the project's order, with no stored condition. A Canceled task counts as complete for this check, so it does not hold back the tasks after it. In any order, every task in the project can run at any time.

```text
"Paint the bedroom": Buy paint, Move furniture, Tape edges
in order:  Move furniture waits until Buy paint is complete
any order: Move furniture can run first
```

A project can have unlock conditions, the same as a task, including the condition "another project complete". While a project is locked, none of its tasks can run.

````text
"Paint the bedroom" unlocks when "Fix the drywall" is complete
"Fix the drywall" has 2 of 3 tasks complete -> Paint the bedroom locked
the last drywall task is done -> Paint the bedroom unlocks
``` Every task in the project stays visible, including a task that cannot run yet. A project's estimate is the sum of its tasks' estimates.

A project can have a start date. Its tasks stay hidden until that date.

````
