# Glossary

Each entry defines one term used across the product docs. The first line is the definition. The bullets are the rules for the term.

### Achievement

An achievement is a reached goal, or a level move up in a progression or a habit.

- A level move up is an achievement only the first time the progression or habit reaches that level.
- Each achievement has a trophy image.
- An achievement shows:
  - the conditions that were met
  - the history records that met them
  - the level or goal as it was when reached

Example: The push-up progression moves from L2 to L3 on Nov 1, which records the achievement "Reached L3". A later move from L2 back to L3 records no new achievement.

### Announcement

An announcement is a spoken message that Run My Day plays.

- Each kind of announcement has its own on or off setting, stored on the item it announces.
- The text of each announcement comes from a template.
- Announcements never overlap. An announcement that falls due while another plays starts when the other ends.
- Announcements due at the same moment play in this order:
  1. block end
  2. block start
  3. overbooked
  4. routine complete
  5. routine start
  6. resuming
  7. step start
  8. block-end warning
  9. time-left warning
  10. halfway
  11. next up
  12. nag

Example: At 07:00, "Morning block" plays, then "Morning routine", then "Shower, 10 minutes".

### Appointment

An appointment is an event on an appointments calendar.

- Run My Day warns you before each appointment.
- A running routine is paused during an appointment. The pause lasts until you resume.
- An appointment that overlaps a block takes its time out of the block's room.
- Time during an appointment is not free time.

Example: A Dentist appointment from 09:30 to 09:45 inside the Workout block from 09:00 to 10:00 leaves 45 minutes of room for work.

### Appointments calendar

An appointments calendar is a connected calendar with events that are appointments.

Example: The calendar with the Dentist event is an appointments calendar.

### Automatic

Automatic is a recording mode for a metric on a step.

- With Automatic, the step records a fixed value with no question each time the step ends.

Example: The step "10 push-ups" with an Automatic metric records 10 push-ups each time the step ends.

### Background

Background is where a task sits while another task runs in the foreground.

- A task goes to the background when one of its background steps starts.
- You can also send the current task to the background for any length you choose:
  - Run My Day inserts a temporary background step of that length before the current step.
  - When the temporary background step ends, the current step returns with its elapsed time.
  - The temporary background step is then deleted.
- Sending a task to the background is not a skip.

Example: The office says "call back in 30 minutes", so you send the "Call dentist" task to the background for 30 minutes. "Empty dishwasher" starts now, and the Call step returns at the next step boundary 30 minutes later.

### Background step

A background step is a step that sits between two normal steps of a task and runs in the background.

- A background step needs no input from you.
- A background step ends only when its time runs out.
- A background step's timer keeps running during a pause and an appointment.
- A background step always has a normal step after it in the same task.
- Background steps do not count toward a block's room.
- When a background step ends, its task returns at the next step boundary, even after its block has ended.
- Several returning tasks return in the order their background steps ended.

Example: In the Laundry task, "Dry, 90 min" is a background step between Load dryer and Fold.

### Block

A block is a named period of your day that starts when a block event with the block's title begins.

- A block has an ordered list of routines and task views.
- A block never has a task directly in its list.
- A block's start and end times are the start and end times of its block event as last read.
- A block ends when its time is up, or when its list has nothing left to run in the foreground, whichever comes first.
- A block that repeats its list ends when a full pass over its list runs nothing.
- A block that ended early starts again whenever its list has something to run before its block event ends.
- A block can repeat its list until the block ends.
- History records each run of a block.

Example: The Morning block runs from 07:00 to 07:30 and has the Morning routine in its list.

### Block end

Block end is the announcement that plays when a block ends.

- Its setting is stored on the block.
- It is on for a new block.

Example: At 07:18, "Morning ended" plays.

### Block event

A block event is an event on a blocks calendar.

- A block event with the same title as a block starts that block.
- The match ignores case and leading or trailing spaces.
- A block event of any length starts its block.
- An all-day event never starts a block.
- A block event that matches no block still reserves its time:
  - Nothing runs.
  - The time is not free time.
  - When the event begins, Run My Day warns you once that it matches no block.

Example: A 10-minute "Stretch" block event starts the Stretch block. A "Strech" event from 10:00 to 11:00 matches no block, so nothing runs until 11:00.

### Block start

Block start is the announcement that plays when a block starts.

- Its setting is stored on the block.
- It is on for a new block.

Example: At 07:00, "Morning block" plays.

### Block-end warning

The block-end warning is the announcement that plays a set lead time before a block ends.

- Its setting and lead time are stored on the block.
- A new block has the block-end warning on, 5 minutes before the end.
- A block-end warning that falls due during a pause plays when you resume, with the time actually left.
- When the block ends before you resume, the block end announcement plays instead.

Example: The Morning block ends at 07:30, and at 07:25 "Morning ends in 5 minutes" plays.

### Blocks calendar

A blocks calendar is a connected calendar with events that are block events.

- Run My Day works without a blocks calendar.

Example: The calendar with the "Morning" and "Workout" events is a blocks calendar.

### By completion date

By completion date is a repeat setting under which the next due date is set from the moment you completed the task.

- It applies only to a repeat rule.

Example: "Water plants" repeats every 7 days by completion date and is due Monday the 1st. You complete it on Thursday the 4th, so the next due date is Thursday the 11th.

### By due date

By due date is a repeat setting under which the next due date is set from the old due date.

- A repeat by due date has an if missed setting.

Example: "Water plants" repeats every 7 days by due date and is due Monday the 1st. You complete it on Thursday the 4th, so the next due date is Monday the 8th.

### Calendar

A calendar is an external calendar that Run My Day reads and never changes.

- Run My Day reads events from 24 hours back to 14 days ahead.
- A failed read keeps the events from the last good read.
- Each connected calendar is a blocks calendar or an appointments calendar.

Example: You move the Workout event's end to 10:30 in your calendar, and the next read gives the Workout block the new end time.

### Catch up

Catch up is an if missed choice.

- With it, a late completion moves the due date to the next occurrence after the old due date.

Example: Rent is owed for March and April, so each missed month stays due.

### Category

A category is a label that groups tasks.

- A task has at most one category.
- Categories have an order you set.

Example: "Pay rent" and "Update the budget" are in the Bills category.

### Comment

A comment is a dated log entry on a task.

- Each comment can have images.

Example: On "Fix sink", the Nov 3 comment says "Plumber says the valve is worn" and has a photo of the valve.

### Condition

A condition is a check against your history of completions, metric values, and dates.

- Unlock conditions, habits, goals, and progression levels use conditions.
- A condition is stored on the item that it changes.
- Conditions are never circular.
- Deleting anything that an unmet condition points at is refused.

Example: "Fix bike" has the unlock condition "Buy tube" complete.

### Current step

The current step is the one step that runs in the foreground.

- Exactly one step is current at a time.
- A step stays current until one of these happens:
  - You confirm it done.
  - Its time runs out, and wait for done is off.
  - You skip it.
  - You send its task to the background.
  - A task view's limit ends at its boundary.
  - An interruption stops it.

Example: In the Laundry task, Load dryer becomes the current step after "Wipe counters" ends.

### Day starts at

Day starts at is a setting that sets which date counts as today for every day rule, such as due today and repeats.

- Its default is 4:00.
- Every day rule uses the time zone stored in your settings.

Example: With the day starting at 4:00, a task due Thursday with no due time is still due today at 1:00 on calendar Friday.

### Due date

A due date is the date by which a task is to be done.

- A due date is optional.
- A due date without a due time lasts until your day ends.
- A task with a due date plays as a routine entry when its due date is today or earlier.
- A skip leaves the due date unchanged.

Example: "Pay rent" is a one-time task due Dec 1.

### Due time

A due time is an optional clock time on a due date.

- A due time uses calendar dates, not the day starts at setting.

Example: "Due Fri 02:00" means 02:00 on calendar Friday.

### Elapsed time

Elapsed time is the time a step has run so far.

- Paused time does not count toward elapsed time.
- An interrupted step keeps its elapsed time.

Example: The Workout block ends during Squats, and Squats keeps 3 of 5 minutes elapsed.

### Estimate

An estimate is the planned length of a step.

- Every step has an estimate.
- A task's estimate is the sum of its steps' estimates.
- A session's estimate is the sum of its steps' estimates.
- A project's estimate is the sum of its tasks' estimates.
- A looped step or a looped routine entry counts as its estimate multiplied by its loop count.

Example: The step "10 push-ups" has an estimate of 2 minutes and 3 loops, so it counts as 6 minutes.

### Extend

Extend adds time to the current step's countdown for this run only.

- The step's estimate does not change.
- The step's real time, including the extension, feeds learned estimates.
- An extension is any positive length in seconds, minutes, or hours.
- Extending a step in overtime gives it that much time from now.
- A background step can be extended like any other step.

Example: Pack gym bag has an estimate of 5 minutes. At 2 minutes of overtime you extend it by 5 minutes, so the countdown ends at 12 minutes.

### Filter

A filter is the set of conditions in a task view that selects tasks.

- A filter is a group that matches all or any of its conditions.
- Each condition in a filter is a field condition or another group.
- A filter nests at most 3 group levels deep.
- A filter with no conditions matches every task.
- A filter can include or exclude tasks that belong to a routine.
- A filter condition can match tasks with an ID in a list you choose.
- A filter can match one or more statuses.
- A filter on a parent tag also matches tasks tagged with any tag nested under it.

Example: A filter that matches any of tag "writing" or ID in "Prep slides" shows every task tagged "writing" and also "Prep slides".

### Free entry

A free entry is a metric value that you add directly, outside a step.

- A habit's metric values come from free entries and from steps.

Example: You log 24 oz each time you finish a water bottle.

### Free time

Free time is time with no block running, no appointment, no block event that matches no block, and no on-demand run.

- No task starts in free time by schedule.
- The only work that runs in free time:
  - a task in the background returning to run its next step
  - something you start on demand
- The free time announcement plays at the start of each stretch of free time.

Example: The Morning block ends at 07:18, and free time lasts until the Work block at 08:00.

### Free time announcement

The free time announcement gives the end of a stretch of free time and the next event.

- When nothing follows on the calendar, it says "Free time for the rest of the day".
- Its setting is stored in your app settings.
- It is on by default.

Example: At 07:18, "Free time until 08:00, then Work" plays.

### Goal

A goal is a condition to reach once, and it is then done.

- A goal completes the first time its conditions pass.
- A deadline is optional.
- A goal with a deadline shows its pace: ahead, on track, or behind.
- A reached goal becomes an achievement.
- Run My Day ships built-in goals with fixed conditions.

Example: A built-in goal is a 30-day streak.

### Guidance

Guidance is how Run My Day guides you through your day.

- Guidance uses voice announcements, sound cues, music cues, vibration, and notifications.
- You choose which of these Run My Day uses.

Example: At 07:00, "Shower, 10 minutes" plays as the Shower step starts.

### Habit

A habit tracks a metric for unplanned behavior, logged after the fact.

- A habit's metric values come from free entries and from steps.
- A habit creates no tasks.
- A habit updates from metric values. You never tick off a habit directly.
- The active habit level's condition sets what each day must meet. The condition is a metric condition over a sliding window of N days, weeks, months, or years.
- Each day passes or misses, based on the window that ends that day.
- A habit shows:
  - its current streak
  - the percentage of passing days this week, this month, and this year
- A habit can have levels and nudges.
- A habit never finishes.
- Archiving a habit stops tracking. Unarchiving it shows its full history again.

Example: A water habit starts with the condition "60 oz or more in any 1 day". A gym habit has the condition "gym 3 times in any 7 days".

### Habit level

A habit level is a level of a habit.

- Each habit level has its own condition, including its own window.

Example: The water habit's first habit level is 60 oz a day. After 7 days in a row at or above 60 oz, the habit moves up to the 70 oz habit level.

### Halfway

Halfway is a step warning that plays at the middle of the step's time.

- Its setting is stored on the step.
- It is off for a new step.

Example: The 30-minute step "Draft" starts at 07:00, and at 07:15 "Halfway through Draft" plays.

### History

History is the record of every action taken in Run My Day, and of every edit to a definition.

- Any definition as it was at any past moment follows from history.
- Editing a definition never changes what history says about the past.

Example: History records "Shower done, Pack gym bag interrupted (3 of 5 min), Vitamins not reached" and the Morning routine run as incomplete.

### If missed

If missed is a setting on a repeat by due date.

- It sets where the due date moves after a late completion.
- Its choices are:
  - still due, the default
  - catch up
  - let go

Example: "Push-ups" repeats Monday, Wednesday, and Friday, and on Friday it is still due Monday.

### Inbox

Inbox is the status of a new task that has not been reviewed yet.

- A task created by quick capture, by an import, or by an AI tool has the Inbox status.
- A task with the Inbox status cannot run.
- An inbox task is reviewed with one of these actions:
  - Accept moves the task to Ready.
  - Decline moves the task to Canceled.
  - Mark as duplicate moves the task to Canceled and links it to the existing task.
  - Snooze hides the task from the inbox until a time you choose.

Example: During the Morning routine you add the task "Call the dentist" by quick capture. "Call the dentist" has the Inbox status until you accept it that evening.

### Interrupt when done

Interrupt when done is a setting on a background step.

- It is off by default.
- With it off, the task returns at the next step boundary when the background step ends.
- With it on, the end of the background step interrupts the current step at once.
- With it on, the task's next step starts at once, even during a pause.

Example: The "Ride" background step of 12 minutes ends at 09:12 and interrupts "Write email" with 7 minutes elapsed.

### Interruption

An interruption stops a running step before it ends.

- These can cause an interruption:
  - a block end
  - an appointment
  - your own stop
  - a background step with interrupt when done
- A task view's limit never causes an interruption.
- An interrupted step is not ended.
- An interrupted step resumes later with its elapsed time.
- History records each interruption.

Example: The Work block ends 12 minutes into the 30-minute step "Draft", and on Tuesday Draft resumes at 12 minutes.

### Learned estimate

Learned estimate is a step setting.

- With it on, the step's estimate is a trimmed average of the real times of the step's latest 5 completed loops.
- The highest and the lowest time are dropped, and the rest are averaged.
- Learning starts once the step has at least 3 completed loops.
- A skipped step does not feed learned estimates.

Example: With real times of 8, 10, 12, and 40 minutes, the kept times are 10 and 12, and the estimate is 11 minutes.

### Let go

Let go is an if missed choice.

- With it, a missed date passes, and the task is never overdue.
- When the day ends without a completion, the due date moves to the next occurrence.

Example: "Push-ups" repeats Monday, Wednesday, and Friday. You miss Monday and Wednesday. On Thursday nothing shows, and on Friday it is due Friday.

### Level

A level is one stage in the ordered list of levels of a progression or a habit.

- Exactly one level is active at a time.
- The active level is the level in effect now.
  - Progression: the active level's rotation sets which session is due.
  - Habit: the active level's condition is what each day must meet.
- A level's number is its position in the order.
- Goals and conditions point at a level itself, never at its number.
- Each level can have move-up conditions and move-down conditions.
- Every level stays editable.
- The two kinds of level are progression level and habit level.

Example: The water habit moves from its 60 oz level up to its 70 oz level when the 60 oz level's move-up conditions pass.

Example: The push-up progression's active level is L5, so L5's rotation sets today's session. The water habit's active level is 70 oz, so today passes at 70 oz.

### Limit

A limit is an optional cap on each run of a task view in a block.

- A limit is a number of tasks, a number of steps, or a number of minutes.
- Each run of the task view ends when its limit is reached.
- A minutes limit ends at a step boundary when either:
  - the time is up
  - the next step's estimate does not fit in the minutes remaining
- The first step of each run always starts.
- A partly done task that a task view continues counts toward the tasks limit.
- Paused time does not count toward a minutes limit.

Example: The Errands view has a 10-minute limit. After steps of 4 and 3 minutes, the next step of 5 minutes does not fit, so the run ends.

### Loop

A loop is one repetition of a step or a routine entry, which repeats a set number of times.

- Loops nest.
- Each loop of a routine entry runs every one of its entries in order, with their own loops.
- A step's estimate covers one loop.
- A loop's real time is its total elapsed time across interruptions.

Example: The Circuit routine runs 3 loops, and its step "10 push-ups" runs 2 loops, so the step runs 6 times.

### Loop number

Loop number and loop total are step start template variables.

- They refer to the nearest loop that contains the step.
- A loop number has no announcement of its own.

Example: A 2-second step "Round" with the template "Round {loop number} of {loop total}" plays "Round 1 of 3".

### Metric

A metric is a measured value.

- A step can record a metric value.
- You can also add, edit, or remove metric entries directly as free entries.
- Each metric on a step has one recording mode.
- A step records its metrics every time it ends.
- The next step starts only after every metric of the step is recorded.

Example: The step "Push-ups" records the metric "push-ups".

### Move-down conditions

Move-down conditions are conditions on a level that move a progression or habit down one level when they pass.

- Move-down conditions are optional.
- The bottom level has no move-down conditions.

Example: The push-up progression moves from L3 to L2 on Nov 10.

### Move-up conditions

Move-up conditions are conditions on a level that move a progression or habit up to the next level when they pass.

- The top level has no move-up conditions.
- A progression move up does not happen while the new level does not fit in the blocks that run it.
- A habit move up happens as soon as its move-up conditions pass.

Example: After 7 days in a row at or above 60 oz, the water habit moves to 70 oz.

### Nag

The nag is the announcement that nagging repeats during overtime.

- Its default template is "{step name} is over time".

Example: At 07:05:30, Pack gym bag's nag plays.

### Nagging

Nagging is a repeated announcement that plays while a step needs your input.

- Nagging is a step setting, off by default.
- Its interval is at least 30 seconds, 30 seconds by default.
- A step needs your input:
  - during overtime with wait for done
  - while a metric prompt is unanswered
- Nagging stops when you confirm done, answer the prompt, extend, skip, or pause.

Example: Pack gym bag has nagging every 30 seconds, so after its countdown reaches zero at 07:05, the nag plays at 07:05:30 and 07:06.

### Next up

Next up is a step warning that plays a set time before the step's time runs out and gives the next step.

- Its setting is stored on the step.
- It is off for a new step.

Example: At 07:29, "Next: Review" plays during the step "Draft".

### Normal step

A normal step is a step that is not a background step.

- A normal step runs in the foreground as the current step and needs you.
- Only normal steps count toward a block's room.

Example: In the Laundry task, Load washer is a normal step.

### Notes

Notes is one Markdown text on a task with the current facts.

- Notes can have links, embedded images, and collapsible sections.

Example: The notes on "Fix sink" list the parts to buy, a link to the faucet's install video, and a collapsible section with the steps that did not work last time.

### Nudge

A nudge is an announcement during the day that compares your progress on a habit with the active level's condition.

- Each habit has a nudge frequency setting, which can be never.

Example: "30 of 60 oz, and it's 3 pm".

### On-demand run

An on-demand run is a run of a routine, task, or session that you start yourself, outside the calendar.

- Time during an on-demand run is not free time.

Example: On Saturday, with no block on the calendar, you start the Morning routine yourself.

### One-time task

A one-time task is a task without a repeat.

- A project has only one-time tasks.

Example: "Pay rent" is a one-time task due Dec 1.

### Overbooked

Overbooked is the announcement that plays when a block starts with more work than room.

- It gives the minutes over.
- Its setting is stored on the block.
- It is on for a new block.
- The first step starts anyway.
- Overbooked is also one of the three ways a task is unscheduled.

Example: The Morning block has 30 minutes and 45 minutes of steps, so at 07:00 "Morning block is overbooked by 15 minutes" plays.

### Overtime

Overtime is the time a step with wait for done runs past its estimate until you confirm it done.

- A step enters overtime with no sound.

Example: Pack gym bag has an estimate of 5 minutes, and you confirm done at 7:15, so overtime is 2:15.

### Pause

A pause stops the run.

- While paused, all sound stops, except the end of a background step with interrupt when done.
- Confirming done or skipping while paused ends the pause, and the next step starts at once.
- Paused time does not count toward elapsed time or toward a minutes limit.
- A pause can have a length. A timed pause ends when its length runs out.
- A block that ends during a pause ends the pause and interrupts the step.
- A background step's timer keeps running during a pause.

Example: Dishes pauses at 4 minutes elapsed and resumes at 4 minutes elapsed with 6 minutes left.

### Priority

A priority is one value from a fixed set on a task.

- The values are: no priority, low, medium, high, and urgent.
- A new task has no priority.

Example: "Fix sink" has the priority urgent, and "Clean the stovetop" has the priority low.

### Progression

A progression is an ordered list of levels.

- Exactly one level is active at a time.
- A progression changes levels automatically when its move-up conditions or move-down conditions pass.
- A progression runs as a routine entry or on demand.
- A progression routine entry plays the active level's session due that day.
- A progression routine entry is passed over on a rest day.
- Before a progression's session starts, you can choose a lower level for that one run.

Example: Push-ups is a progression with L5 as its active level.

### Progression level

A progression level is a level of a progression.

- Each progression level is a whole training plan: a set of sessions and one rotation for them.

Example: The push-up progression's first progression level is 10 push-ups twice a week. A later progression level is a two-week rotation with handstand push-ups one day and triangle push-ups another.

### Project

A project is an ordered list of one-time tasks.

- A project never contains a recurring task.
- A project's tasks run in their set order.
- A task in a project can run only when every earlier task in the project is complete.
- Every task in the project stays visible.
- A project can have a start date. Its tasks stay hidden until that date.

Example: The "Move house" project has the tasks Book movers, Pack kitchen, and Return keys, in that order. Pack kitchen runs only after Book movers is complete.

### Prompt

Prompt is a recording mode for a metric on a step.

- With Prompt, the step asks for the value when it ends.
- The next step starts after you answer.
- You answer only by giving the value.

Example: You confirm "Push-ups" done, "How many push-ups?" plays, and you answer 12.

### Real time

Real time is the time a step actually took, from its start to its end.

- Confirming done sets a step's real end time.
- Real time includes extensions and excludes paused time.
- A skipped step records no real time.
- Real times feed learned estimates.

Example: You confirm Dishes done at 6 minutes of a 10-minute estimate, so its real time is 6 minutes.

### Recording mode

A recording mode is the setting that sets how a metric on a step is recorded.

- Each metric on a step has one recording mode: Automatic or Prompt.

Example: The step "10 push-ups" has the metric "push-ups" with recording mode Prompt.

### Recurring task

A recurring task is one task with a repeat.

- Its due date moves forward each time you complete it.
- A missed recurring task stays overdue until you complete it or move its due date.
- When a recurring task completes:
  1. It gets the Done status, and history records the change.
  2. It gets the Ready status, and history records the change.
  3. Its due date moves to the next due date.
  4. Its steps are reset to the Ready status.

Example: "Water plants" repeats Monday, Wednesday, and Friday.

### Reminder

A reminder is an announcement that you set for a length of time from now or for a clock time.

- A reminder has no task.
- You can set a reminder at any time, including in free time.
- When the reminder's time comes, its announcement interrupts whatever is running.

Example: At 10:05 in free time you set a reminder "Ride is here" for 12 minutes from now. At 10:17, "Ride is here" plays and interrupts whatever is running.

Example: At 13:40 during the Work block you set a reminder "Call the pharmacy" for 15:00. At 15:00, "Call the pharmacy" plays and interrupts the current step.

### Repeat

A repeat is the setting on a recurring task that sets its next due date.

- A repeat has either a repeat rule or repeat dates:
  - A repeat rule is every N days, weeks, months, or years. It repeats by due date or by completion date.
  - Repeat dates are a list of dates. They repeat by due date.
- An occurrence is one date that a repeat falls on.
- A repeat ends never, on a date, or after a number of repeats.

Example: "Rent on the 1st" repeats monthly by due date.

### Rest day

A rest day is a rotation slot with no session.

- A rest day passes when a day passes.
- A progression routine entry is passed over on a rest day.

Example: The 14-day standing postures rotation has rest days on day 5 and day 14.

### Resuming

Resuming is the announcement that plays when a task returns to the foreground partway through.

- Its setting is stored on the task.
- It is on for a new task.
- It plays before the next step's step start announcement.

Example: At 09:52, "Resuming Laundry" plays, then "Load dryer, 5 minutes".

### Room

A block's room is the time a block has for work.

- An appointment that overlaps a block takes its time out of the block's room.
- Only normal steps count toward room.
- A partly done task counts only its steps with the Ready or Interrupted status.

Example: The Housework block has 60 minutes and uses 50 minutes of room, so 10 minutes are spare.

### Rotation

A rotation is a progression level's schedule: an ordered list of slots.

- Rotations exist only on progression levels.
- A rotation starts at its first slot on the day its level becomes active.
- A missed slot stays due until you do it, and every later slot shifts by a day.
- A skip on a session keeps the rotation on the same slot, and every later slot shifts by a day.
- An on-demand run of the due session counts as doing its slot, and the rotation moves to the next slot.
- An on-demand run of any other session leaves the rotation on the same slot.
- An on-demand run on a rest day leaves the rotation on the rest day. The rest day passes when the day passes.

Example: In a 14-day rotation of standing postures, you are sick on day 3, so on day 4 the rotation is still on Triangle and Chair moves to day 5.

### Routine

A routine is an ordered list of routine entries that repeats.

- A routine has no steps of its own.
- A routine inside a routine works as a section.
- A routine can belong to many blocks and many routines.
- A routine never contains itself, directly or through other routines.
- A routine runs from a block or on demand.
- A routine takes no limit.
- Each run of a routine runs from its start to its end.
- History records each routine run as:
  - complete, when its last entry ends
  - incomplete, when the run stops before then

Example: The Morning routine has the entries Shower, Pack gym bag, and Vitamins.

### Routine complete

Routine complete is the announcement that plays when a routine run completes.

- Its setting is stored on the routine.
- It is on for a new routine.

Example: At 07:15, "Morning routine complete" plays.

### Routine entry

A routine entry is one item in a routine: a task, a progression, or another routine.

- A task entry with a due date plays when its due date is today or earlier.
- A task entry without a due date plays every time until you complete it.
- A progression entry plays when the active level's rotation has a session due.
- A routine entry that is a routine plays every time.
- A task entry that cannot run is passed over with no announcement.
- Any routine entry can loop a set number of times.

Example: The Circuit routine is a routine entry in the Workout routine with 3 loops.

### Routine start

Routine start is the announcement that plays when a routine run starts.

- Its setting is stored on the routine.
- It is on for a new routine.

Example: At 07:00, "Morning routine" plays.

### Session

A session is a planned bout of practice inside a progression level.

- A session has a title, steps, and an estimate.
- A session's steps record metrics.
- A session is not a task. A session has:
  - no repeat
  - no due date
  - no unlock conditions
  - no place in a project or a task view
- The level's rotation sets when a session is due.
- A session belongs to exactly one level of one progression.
- You can also run a session on demand.

Example: "Wide push-ups" and "Tree pose" are sessions.

### Skip

A skip passes a step, a task, or a session without doing it.

- Skipping a task means "not now":
  - A skip changes nothing on the task.
  - History records the skip.
  - Skipping a task skips all its remaining steps.
  - A skipped task stays out of every task view for the rest of the block's block event.
- Skipping a session means "not today":
  - The rotation stays on the same slot.
  - Every later slot shifts by a day.
- A skipped step records no real time.

Example: You skip "Water plants" on Monday, so it stays due Monday and plays again on Tuesday.

### Skip count

A task's skip count is the number of times you skipped it since you last completed it.

- It is computed from history.
- Only skips you choose count.
- A block that ends before reaching a task does not raise its skip count.
- Sending a task to the background does not change the skip count.
- Undoing a skip removes it from the skip count.

Example: You skip "Fix sink" on Monday, so its skip count is 1.

### Slot

A slot is one position in a rotation.

- Each slot has one of the level's sessions or is a rest day.

Example: Day 1 of the standing postures rotation is the Tree slot.

### Start sound

Start sound is a step setting: none, or a sound you pick from the sounds Run My Day ships.

- A new step has none.
- A start sound plays at the step's start.
- The step start announcement follows the start sound.

Example: The 4-second step "In" plays "soft chime" at 0 seconds and "In" at 0.15 seconds.

### Status

A status is a task's state.

- A task has one status.
- There are six fixed statuses: Inbox, Backlog, Ready, Started, Done, and Canceled.
- Statuses cannot be added, renamed, or removed.
- A task created in the task editor has the Ready status.
- A task with the Inbox, Backlog, or Canceled status cannot run.
- A task with the Backlog status is never checked for being unscheduled.

Example: You set "Fix sink" to Started when you start on it.

### Step

A step is a small unit of work inside a task or a session.

- Steps run in order.
- Every step has an estimate.
- A step can record a metric value.
- A step ends as done or skipped.
- A step can loop a set number of times.
- A step is a normal step or a background step.

Example: "10 push-ups" is a step in the Push-up task.

### Step status

A step status is a step's state.

- A step has one step status.
- There are six fixed step statuses:
  - Ready: the step has not run in this pass of its task.
  - Current: the step runs in the foreground.
  - Background: the step is a background step, and its time is counting down.
  - Interrupted: the step stopped partway and resumes later with its elapsed time.
  - Done: the step ended when you confirmed it done or when its time ran out.
  - Skipped: the step ended when you skipped it or skipped its task.
- A step ends as Done or Skipped.

Example: Partway through the Laundry task, Load washer is Done, Wash is Background, and Load dryer, Dry, and Fold are Ready.

### Step start

Step start is the announcement that plays when a step starts.

- Its setting is stored on the step.
- It is on for a new step.
- Its variables are step name, estimate, task name, loop number, and loop total.

Example: At 07:00, "Shower, 10 minutes" plays.

### Still due

Still due is the default if missed choice.

- With it, a missed task stays due until you complete it once.
- That completion moves the due date to the next occurrence after today.

Example: "Push-ups" repeats Monday, Wednesday, and Friday. You miss Monday and Wednesday. On Thursday it is still due, you complete it once, and it is due Friday.

### Streak

A habit's streak is the number of passing days in a row.

- A level change never breaks a streak.
- Any day the active level's condition is not met breaks the streak.

Example: The water habit met "60 oz or more in any 1 day" on each of the last 12 days, so its streak is 12.

### Tag

A tag is a label on a task.

- A task has any number of tags.
- Tags have an order you set.
- Tags nest up to three levels deep.

Example: "Water plants" is tagged Home/Garden/Watering.

### Task

A task is a unit of work with an ordered list of steps, with at least one step.

- A new task gets one step with the same title as the task.
- A task has:
  - one status
  - one priority
  - at most one category
  - any number of tags
  - notes
  - comments
- A task can have a due date and a repeat.
- A task completes once every step is done or skipped and at least one step is done.
- A completed task gets the Done status, and history records the change.
- A task with every step skipped counts as skipped.
- A task keeps its completed steps when a run stops partway.
- A task cannot run when any of these is true:
  - Its status is Inbox, Backlog, or Canceled.
  - Its status is Done.
  - It has an unlock condition that is not met.
  - It has an earlier task in its project that is not complete.
- A task has no subtasks.
- A task can have a start date. The task stays hidden until that date.

Example: "Clean kitchen" has the steps Dishes, Counters, and Floor.

### Task view

A task view is a saved filter and sort over tasks.

- A task view is the only way a task outside a routine reaches a block.
- A block's list can have the same task view in more than one position.
- Each run of a task view continues from the point where its previous run ended.
- A task view can have a limit.
- A run of a task view without a limit ends when its filter matches no more tasks that can run.
- A position is passed over when its task view's filter matches no task that can run.
- A completed task does not run again in any task view in that block run.

Example: The Email view in the Admin block has a limit of 1 task.

### Template

A template is the editable text of an announcement.

- A template is limited to 200 characters.
- Each kind of announcement has its own variables.

Example: The default overbooked template is "{block name} is overbooked by {minutes over}".

### Time-left warning

The time-left warning is a step warning that plays a set time before the step's time runs out.

- Its setting is stored on the step.
- It is off for a new step.

Example: At 07:25, "5 minutes left" plays during the step "Draft".

### Time window

A time window is an unlock condition that is met while the current time is inside the window.

- A time window happens once, or repeats every year, month, week, or day.
- A task with a time window condition is locked outside the window and unlocks when the window starts.
- A due date that falls while the task is locked is never missed.
- When the task unlocks, such a due date moves to the first occurrence inside the window.
- A task can have several time window conditions. With the "any one" setting, the task is unlocked inside any of its windows.

Example: "Wipe condensation off the windows" repeats daily and has the time window every year, October 1 through March 31. You last complete it on March 31. It is hidden from April 1, unlocks on October 1, and is due October 1, not overdue.

Example: "Walk the dog" unlocks when any one condition is met. Its time windows are every week Mon–Fri 06:00–08:00, and every week Sat–Sun 08:00–10:00.

### Undo

Undo reverses your latest done or skip of a step, with no time limit.

- Only the latest one can be undone.
- The undone step's countdown continues as if the done never happened.
- The step that started after it goes back to the Ready status.
- Undo after the block ended starts nothing. The undone step gets the Interrupted status.
- History records the undo as an action.

Example: You confirm Dishes done by mistake at 09:06, undo at 09:07, and Dishes is current again with 7 minutes elapsed.

### Unlock conditions

Unlock conditions are a list of conditions on a task.

- A task without its unlock conditions met is locked.
- A locked task stays hidden until it unlocks.
- Each task has a setting for whether it unlocks when all of its conditions are met or when any one of them is met.
- An unlock condition is one of these:
  - another task completed a set number of times
  - a metric condition
  - a time window
- A task shows its unlock conditions.
- No task's unlock conditions lead back to itself.

Example: "Fix bike" has the unlock condition "Buy tube" complete.

### Unscheduled task

A task is unscheduled when no block event before its due date is calculated to reach it. A session is unscheduled when no block's routine contains its progression.

- A session has no due date, so a session is checked only for that one case.
- A progression with its rotation on a rest day is never checked, because no session is due.
- A task is unscheduled in one of three ways:
  - No block: no block's task view filter matches it, and no block's routine contains it.
  - Not on the calendar: no block event for a block that could reach it comes before its due date.
  - Overbooked: the work ahead of it fills the block events before its due date.
- The check covers each task that is overdue or due within the next 7 days.
- A task without a due date is checked only for No block.

Example: "Renew tag" is due Nov 4, so on Nov 1 a block must reach it by Nov 4.

Example: The Push-ups progression is in no routine that any block runs, so its session "Wide push-ups" is unscheduled.

### Wait for done

Wait for done is a step setting.

- With it off, the next step starts when the step's time runs out.
- With it on, the step counts into overtime until you confirm it done.
- The last step of a task follows its own wait for done setting.

Example: Pack gym bag has an estimate of 5 minutes with wait for done, so it runs into overtime until you confirm it done.
