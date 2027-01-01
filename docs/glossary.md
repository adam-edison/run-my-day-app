# Glossary

Each entry defines one term used across the product docs, with an example. The rules for each term are in the feature files in `docs/domain-model/`.

### Achievement

An achievement is a reached goal, or a level move up in a progression or a habit.

Example: The push-up progression moves from L2 to L3 on Nov 1, which records the achievement "Reached L3". A later move from L2 back to L3 records no new achievement.

### Activity log

The activity log is the record of each event in Run My Day, with its time, its item, and the old and new values of each field that changed.

Example: The activity log records "Shower done, Pack gym bag interrupted (3 of 5 min), Vitamins not reached" and the Morning routine run as incomplete.

### Announcement

An announcement is a spoken message that Run My Day plays. The kinds of announcement are:

- **Block start:** plays when a block starts.
- **Block end:** plays when a block ends.
- **Block-end warning:** plays a set lead time before a block ends.
- **Overbooked:** plays when a block starts and a routine in it does not fit.
- **Routine start:** plays when a routine run starts.
- **Routine complete:** plays when a routine run completes.
- **Step start:** plays when a step starts.
- **Resuming:** plays when a task returns to the foreground partway through.
- **Halfway:** a step warning that plays at the middle of the step's time.
- **Time-left warning:** a step warning that plays a set time before the step's time runs out.
- **Next up:** a step warning that plays a set time before the step's time runs out and gives the next step.
- **Nag:** the announcement that nagging repeats during overtime.
- **Free time announcement:** gives the end of a stretch of free time and the next event.

Example: At 07:00, "Morning block" plays, then "Morning routine", then "Shower, 10 minutes".

### App downtime

App downtime is time while no device runs your day, such as when the phone's battery dies. A run counts by the clock during app downtime. A lost network connection is not app downtime.

Example: "Stretch" is 45 minutes long and starts at 07:05. The phone dies at 07:10 and runs again at 07:40. Stretch has 10 minutes left.

### Appointment

An appointment is an event on an appointments calendar.

Example: A Dentist appointment from 09:30 to 09:45 inside the Workout block from 09:00 to 10:00 leaves 45 minutes of room for work.

### Appointments calendar

An appointments calendar is a connected calendar with events that are appointments.

Example: The calendar with the Dentist event is an appointments calendar.

### Archived

Archived is the status of a task that is put away without being deleted. An archived routine is put away the same way. Nothing about either is lost, and either can be restored.

Example: You archive "Old report". It leaves All tasks, shows in the Archived view, and comes back when you set it to Ready.

### Background

Background is where a task sits while another task runs in the foreground.

Example: The office says "call back in 30 minutes", so you send the "Call dentist" task to the background for 30 minutes. "Empty dishwasher" starts now, and the Call step returns 30 minutes later, when the step running at that time ends.

### Background step

A background step is a step that runs in the background, while its task waits and other tasks run.

Example: In the Laundry task, "Dry, 90 min" is a background step between Load dryer and Fold.

### Balance metric

A balance metric is a metric that tracks a running amount. Each entry is a change or a set entry with an absolute value.

Example: "Iron pills left" is set to 90, and each "Take iron" step records -1.

### Block

A block is a named period of your day that starts when a block event with the block's title begins.

Example: The Morning block runs from 07:00 to 07:30 and has the Morning routine in its list.

### Block event

A block event is an event on a blocks calendar.

Example: A 10-minute "Stretch" block event starts the Stretch block. A "Strech" event from 10:00 to 11:00 matches no block, so nothing runs until 11:00.

### Blocks calendar

A blocks calendar is a connected calendar with events that are block events.

Example: The calendar with the "Morning" and "Workout" events is a blocks calendar.

### Buffer

A block's buffer is the minutes at the end of the block that you want to keep free. The overbooked check leaves them out. It is 0 until you set it.

Example: The Morning block runs 07:00-07:30 with a 5-minute buffer, so the block has room for 25 minutes of steps.

### By completion date

By completion date is a repeat setting under which the next due date is set from the moment you completed the task.

Example: "Water plants" repeats every 7 days by completion date and is due Monday the 1st. You complete it on Thursday the 4th, so the next due date is Thursday the 11th.

### By due date

By due date is a repeat setting under which the next due date is set from the old due date.

Example: "Water plants" repeats every 7 days by due date and is due Monday the 1st. You complete it on Thursday the 4th, so the next due date is Monday the 8th.

### Calendar

A calendar is an external calendar that Run My Day reads and never changes.

Example: You move the Workout event's end to 10:30 in your calendar, and the next read gives the Workout block the new end time.

### Category

A category is a label that groups tasks.

Example: "Pay rent" and "Update the budget" are in the Bills category.

### Comment

A comment is a dated log entry on a task.

Example: On "Fix sink", the Nov 3 comment says "Plumber says the valve is worn" and has a photo of the valve.

### Condition

A condition is a check against your completions, metric values, and dates.

Example: "Fix bike" has the unlock condition "Buy tube" complete.

### Count metric

A count metric is a metric that adds up its entries over a window.

Example: "Water" adds up 16 oz and 24 oz to 40 oz for the day.

### Current step

The current step is the one step that runs in the foreground.

Example: In the Laundry task, Load dryer becomes the current step after "Wipe counters" ends.

### Custom unit

A custom unit is a named amount of a standard unit, defined once in your settings for every metric with the same dimension. It is only for entering a value, which is converted to the standard unit before it is stored. It is never a display unit.

Example: "bottle of water" = 16 fl oz, so 2 bottles are recorded as 32 fl oz.

### Day starts at

Day starts at is a setting that sets which date counts as today for every day rule, such as due today and repeats.

Example: With the day starting at 4:00, a task due Thursday with no due time is still due today at 1:00 on calendar Friday.

### Due date

A due date is the date by which a task is to be done.

Example: "Pay rent" is a one-time task due Dec 1.

### Due time

A due time is an optional clock time on a due date. It keeps its clock time when the time zone in your settings changes, unless it has a time zone of its own.

Example: "Due Fri 02:00" means 02:00 on calendar Friday.

### Elapsed time

Elapsed time is the time a step has run so far.

Example: The Workout block ends during Squats, and Squats keeps 3 of 5 minutes elapsed.

### Estimate

An estimate is the planned length of a step.

Example: The step "10 push-ups" has an estimate of 2 minutes and 3 loops, so it counts as 6 minutes.

### Extend

Extend adds time to the current step's countdown for this run only.

Example: Pack gym bag has an estimate of 5 minutes. At 2 minutes of overtime you extend it by 5 minutes, so the countdown ends at 12 minutes.

### Extra completion

An extra completion is a completion of a task with extra completions on while the task is not due. A task without a due date is never due. The task is then Ready again. An extra completion does not move the due date, change the postpone count, or count toward "ends after N times".

Example: "Meditate" is due tomorrow, and you complete it in an evening session tonight. It stays due tomorrow.

### Filter

A filter is the set of conditions in a task view that selects tasks.

Example: A filter that matches any of tag "writing" or ID in "Prep slides" shows every task tagged "writing" and also "Prep slides".

### Fixed

Fixed is a recording mode under which a step records a fixed metric value, with no question, each time the step ends.

Example: The step "10 push-ups" with a Fixed metric records 10 push-ups each time the step ends.

### Free entry

A free entry is a metric value that you add directly, outside a step.

Example: You log 24 oz each time you finish a water bottle.

### Free time

Free time is time with no block running, no appointment, no block event that matches no block, and no on-demand run.

Example: The Morning block ends at 07:18, and free time lasts until the Work block at 08:00.

### Goal

A goal has a condition, and it is done the first time its condition passes.

Example: A built-in goal is a 30-day streak.

### Group

A group is a set of consecutive steps in a task or a session that can loop together. A group contains steps, or groups that contain only steps.

Example: the group "Round", looped 8 times, runs "Work" 20 s and "Rest" 10 s eight times.

### Guidance

Guidance is how Run My Day guides you through your day.

Example: At 07:00, "Shower, 10 minutes" plays as the Shower step starts.

### Habit

A habit tracks a metric for unplanned behavior, logged after the fact.

Example: A water habit starts with the condition "60 oz or more in any 1 day". A gym habit has the condition "gym 3 times in any 7 days".

### Habit level

A habit level is a level of a habit, with its own condition over its own window.

Example: The water habit's first habit level is 60 oz a day. After 7 days in a row at or above 60 oz, the habit moves up to the 70 oz habit level.

### If you miss it

If you miss it is a setting on the due date of a one-time task, or of a repeat by completion date. It sets whether a missed task stays overdue or moves to the next day.

Example: "Call the bank" is due Monday and set to "Move it to the next day". On Tuesday it is due Tuesday.

### If you miss one

If you miss one is a setting on a repeat by due dates or by specific dates that sets what happens to the dates you miss.

Example: "Push-ups" repeats Monday, Wednesday, and Friday, and you miss Monday. With "Skip it", it is due Wednesday on Tuesday.

### Interval metric

An interval metric is a metric that records stretches of time. Each entry has a start and an end, and its duration is computed from them.

Example: "Sleep" records 23:10 to 06:50, a duration of 7 h 40 min.

### Interrupt when done

Interrupt when done is a background step setting under which the end of the background step interrupts the current step at once.

Example: The "Ride" background step of 12 minutes ends at 09:12 and interrupts "Write email" with 7 minutes elapsed.

### Interruption

An interruption stops a running step before it ends.

Example: The Work block ends 12 minutes into the 30-minute step "Draft", and on Tuesday Draft resumes at 12 minutes.

### Keep it overdue

Keep it overdue is the default choice of If you miss it. A missed task stays overdue until you complete it.

Example: "Pay rent" is due Monday. On Tuesday it is overdue.

### Keep just one

Keep just one is a choice of If you miss one under which one missed date stays due, however many you missed.

Example: "Push-ups" repeats Monday, Wednesday, and Friday. You miss Monday and Wednesday. On Thursday it is overdue, you complete it once, and it is due Friday.

### Keep them all

Keep them all is the default choice of If you miss one. Every missed date of a repeat stays due.

Example: Rent is missed for March and April, so each missed month stays overdue until it is paid.

### Learned estimate

Learned estimate is a step setting under which the step's estimate comes from the real times of its latest completed loops.

Example: With real times of 8, 10, 12, and 40 minutes, the kept times are 10 and 12, and the estimate is 11 minutes.

### Level

A level is one stage in the ordered list of levels of a progression or a habit.

Example: The push-up progression's active level is L5, so L5's rotation sets today's session. The water habit's active level is 70 oz, so today passes at 70 oz.

### Limit

A limit is an optional cap on each run of a task view in a block or a routine. It is a number of tasks or minutes.

Example: The Errands view has a 10-minute limit. After steps of 4 and 3 minutes, the next step of 5 minutes starts, and the view stops it after 3 minutes.

### Look-ahead

The look-ahead checks whether the current step's time left fits before the next known stop. When it does not fit, the run screen says so in a line above the countdown.

Example: Morning ends at 07:30 with a 5-minute buffer, so at 07:17 the 10-minute step "Stretch" starts with that line.

### Loop

A loop is one repetition of a step or a group, which repeats a set number of times.

Example: The group "Set" runs 3 loops, and its group "Rep" runs 10 loops, so the step "Down" runs 30 times.

### Loop number

Loop number and loop total are step start template variables.

Example: A 2-second step "Round" with the template "Round {loop number} of {loop total}" plays "Round 1 of 3".

### Metric

A metric is a measured value.

Example: The step "Push-ups" records the metric "push-ups".

### Miss

A miss is a step that was due and not done or skipped by the end of its day. A step with an unmet unlock condition is not missed.

Example: On a day you do nothing, "Take vitamin D" is missed, and "Take iron", limited to Monday, Wednesday, and Friday, is not missed on Tuesday.

### Miss allowance

A miss allowance is a number of missed days that a habit allows in a window without breaking its streak, 0 by default.

Example: With 1 miss per 7 days allowed, one sick day keeps a 20-day streak at 20.

### Move it to the next day

Move it to the next day is a choice of If you miss it under which a missed task becomes due the next day, and is never overdue.

Example: "Call the bank" is due Monday 18:00. On Tuesday it is due Tuesday 18:00.

### Move-down conditions

Move-down conditions are conditions on a level that move a progression or habit down one level when they pass.

Example: The push-up progression moves from L3 to L2 on Nov 10.

### Move-up conditions

Move-up conditions are conditions on a level that move a progression or habit up to the next level when they pass.

Example: After 7 days in a row at or above 60 oz, the water habit moves to 70 oz.

### Nagging

Nagging is a repeated announcement that plays while a step needs your input.

Example: Pack gym bag has nagging every 30 seconds, so after its countdown reaches zero at 07:05, the nag plays at 07:05:30 and 07:06.

### Normal step

A normal step is a step that is not a background step.

Example: In the Laundry task, Load washer is a normal step.

### Notes

Notes is one Markdown text on a task with the current facts.

Example: The notes on "Fix sink" list the parts to buy, a link to the faucet's install video, and the steps that did not work last time under a header that collapses.

### Nudge

A nudge is an announcement during the day that compares your progress on a habit with the active level's condition.

Example: "30 of 60 oz, and it's 3 pm".

### Occurrence

An occurrence is one date that a repeat falls on.

Example: "Push-ups" repeats weekly on Monday, Wednesday, and Friday, so each Monday, Wednesday, and Friday is an occurrence.

### On-demand run

An on-demand run is a run of a routine, task, session, or step that you start yourself, outside the calendar. It has no end time.

Example: On Saturday, with no block on the calendar, you start the Morning routine yourself.

### One-time task

A one-time task is a task without a repeat.

Example: "Pay rent" is a one-time task due Dec 1.

### Overtime

Overtime is the time a step with wait for done runs past its estimate until you confirm it done.

Example: Pack gym bag has an estimate of 5 minutes, and you confirm done at 7:15, so overtime is 2:15.

### Pause

A pause stops the run.

Example: Dishes pauses at 4 minutes elapsed and resumes at 4 minutes elapsed with 6 minutes left.

### Plan of a block

The plan of a block shows only that block, for a week or a month. Each day shows when the block starts, its routines and tasks with their estimates, and the minutes it is overbooked by.

Example: The plan of the Morning block shows that it is overbooked by 15 min on Thursday, and not on Friday.

### Plan of a task view

The plan of a task view shows on which days the tasks of the view come up, and how much time each day takes. It shows a week, a month, or a year.

Example: The plan of the Cleaning view shows that Wash the windows, Clean the oven, and Change the water filter all come up on Saturday, January 16, for 1 h 40 min.

### Plan view

The plan view shows the blocks ahead for a day or a week, with the routines and tasks expected in each block and their estimates.

Example: On Monday, the plan view shows Thursday's Morning block with 60 min planned, overbooked by 15 min. "Calls routine" is listed in Thursday's Evening block.

### Postpone count

A task's postpone count is the number of times you postponed it since you last completed it. You postpone a task when it is due today or overdue and you move it to a day after today.

Example: "Pay rent" is due today and you move it to tomorrow, so its postpone count is 1.

### Priority

A priority is one value from a fixed set on a task: no priority, low, medium, high, or urgent.

Example: "Fix sink" has the priority urgent, and "Clean the stovetop" has the priority low.

### Private server

A private server is a Run My Day server that only devices the owner approves can reach, such as the owner's Tailscale network and the devices that the owner shares the server with through Tailscale.

Example: a self-hoster runs Run My Day on a Mac mini at home, and shares the server with a partner's phone through Tailscale.

### Progression

A progression is an ordered list of levels.

Example: Push-ups is a progression with L5 as its active level.

### Progression level

A progression level is a level of a progression, with a set of sessions and one rotation for them.

Example: The push-up progression's first progression level is 10 push-ups twice a week. A later progression level is a two-week rotation with handstand push-ups one day and triangle push-ups another.

### Prompt

Prompt is a recording mode under which a step asks for the metric value when it ends.

Example: You confirm "Push-ups" done, "How many push-ups?" plays, and you answer 12.

### Public server

A public server is a Run My Day server that anyone on the internet can reach, such as a rented cloud server or the hosted version.

Example: a self-hoster rents a cloud server only for their own use. Anyone on the internet can reach the server's sign-up page.

### Real time

Real time is the time a step actually took, from its start to its end.

Example: You confirm Dishes done at 6 minutes of a 10-minute estimate, so its real time is 6 minutes.

### Recently Added

Recently Added is a built-in task view of the tasks you added in the last 7 days, newest first. It cannot be deleted, renamed, or have its filter edited.

Example: You quick capture "Call the dentist" during the Housework block, and it shows in Recently Added.

### Recording mode

A recording mode is the setting that sets how a metric on a step is recorded: Fixed or Prompt.

Example: The step "10 push-ups" has the metric "push-ups" with recording mode Prompt.

### Recurring task

A recurring task is one task with a repeat.

Example: "Water plants" repeats Monday, Wednesday, and Friday.

### Reminder

A reminder is an announcement that you set for a length of time from now or for a clock time.

Example: At 10:05 in free time you set a reminder "Ride is here" for 12 minutes from now. At 10:17, "Ride is here" plays and interrupts whatever is running.

Example: At 13:40 during the Work block you set a reminder "Call the pharmacy" for 15:00. At 15:00, "Call the pharmacy" plays and interrupts the current step.

### Repeat

A repeat is the setting on a recurring task that sets its next due date.

Example: "Rent on the 1st" repeats monthly by due date.

### Repeat dates

Repeat dates are a list of dates that a repeat falls on.

Example: "Dentist checkup" has the repeat dates March 3, April 19, and June 2.

### Repeat rule

A repeat rule is a repeat every N days, weeks, months, or years.

Example: "Push-ups" has the repeat rule weekly on Monday, Wednesday, and Friday.

### Rest day

A rest day is a rotation slot with no session.

Example: The 14-day standing postures rotation has rest days on day 5 and day 14.

### Room

A block's room is the time a block has for work.

Example: The Housework block has 60 minutes and uses 50 minutes of room, so 10 minutes are spare.

### Rotation

A rotation is a progression level's schedule: an ordered list of slots.

Example: In a 14-day rotation of standing postures, you are sick on day 3, so on day 4 the rotation is still on Triangle and Chair moves to day 5.

### Routine

A routine is an ordered list of routine entries that repeats.

Example: The Morning routine has the entries Shower, Pack gym bag, and Vitamins.

### Routine entry

A routine entry is one item in a routine: a task, a progression, a task view, or another routine.

Example: The Cleaning routine is a routine entry in the Morning routine.

### Running device

The running device is the one device that runs your day and plays its announcements. "Run here" on another device, or starting a run on it, makes that device the running device.

Example: The phone runs Morning, and the open laptop shows "Morning" with "Run here".

### Session

A session is a planned bout of practice inside a progression level.

Example: "Wide push-ups" and "Tree pose" are sessions.

### Skip

A skip passes a step, a task, or a session without doing it.

Example: You skip "Water plants" on Monday, so it stays due Monday and plays again on Tuesday.

### Skip it

Skip it is a choice of If you miss one under which a missed date is dropped, and the task moves to its next date.

Example: "Stretch" is set to "Skip it" and repeats Monday, Wednesday, and Friday. You miss Monday, and on Tuesday it is due Wednesday.

### Sleep block

The Sleep block is a built-in block. While it runs, nothing runs and Run My Day is silent.

Example: "Sleep" 23:00-07:00 keeps a background step that ends at 02:00 silent until 07:00.

### Slot

A slot is one position in a rotation.

Example: Day 1 of the standing postures rotation is the Tree slot.

### Spacing

Spacing is a minimum time, a maximum time, or both, that a routine requires between two of its steps, counted from the estimates of the steps between them.

Example: "Take thyroid pill" comes at least 30 minutes before "Eat breakfast".

### Start sound

Start sound is a step setting: none, or a sound you pick from the sounds Run My Day ships.

Example: The 4-second step "In" plays "soft chime" at 0 seconds and "In" at 0.15 seconds.

### Status

A status is a task's state: Ready, Started, Done, Canceled, or Archived.

Example: You set "Fix sink" to Started when you start on it.

### Step

A step is a small unit of work inside a task or a session.

Example: "10 push-ups" is a step in the Push-up task.

### Step status

A step status is a step's state: Ready, Current, Background, Interrupted, Done, or Skipped.

Example: Partway through the Laundry task, Load washer is Done, Wash is Background, and Load dryer, Dry, and Fold are Ready.

### Streak

A habit's streak is the number of passing days in a row.

Example: The water habit met "60 oz or more in any 1 day" on each of the last 12 days, so its streak is 12.

### System metric

A system metric is a metric that Run My Day computes from the activity log, with no entries to record: time spent, completions, and misses, for every task, step, and routine, also added up by category and tag.

Example: The habit "meditate at least 10 minutes a day" uses the time spent on the task "Meditate".

### Tag

A tag is a label on a task.

Example: "Water plants" is tagged Home/Garden/Watering.

### Task

A task is a unit of work with an ordered list of steps, with at least one step.

Example: "Clean kitchen" has the steps Dishes, Counters, and Floor.

### Task view

A task view is a saved filter and sort over tasks, with an optional limit.

Example: The Email view has a limit of 1 task.

### Template

A template is the editable text of an announcement.

Example: The default overbooked template is "{block name} is overbooked by {minutes over}".

### Time window

A time window is an unlock condition that is met while the current time is inside the window.

Example: "Wipe condensation off the windows" repeats daily and has the time window every year, October 1 through March 31. It is hidden from April 1 and unlocks on October 1.

Example: "Walk the dog" unlocks when any one condition is met. Its time windows are every week Mon–Fri 06:00–08:00, and every week Sat–Sun 08:00–10:00.

### Time zone of a task

The time zone of a task is the due time setting that says whose clock the due time follows: "Automatic", or a time zone that you choose.

Example: "Call the New York office" is due 9:00 with the time zone New York, so in London it is due 14:00.

### Undo

Undo reverses your latest done or skip of a step, with no time limit.

Example: You confirm Dishes done by mistake at 09:06, undo at 09:07, and Dishes is current again with 7 minutes elapsed.

### Unlock conditions

Unlock conditions are a list of conditions on a task that keep the task locked and hidden until they are met.

Example: "Fix bike" has the unlock condition "Buy tube" complete.

### Unscheduled task

A task is unscheduled when no block event before its due date is calculated to reach it.

Example: "Renew tag" is due Nov 4, so on Nov 1 a block must reach it by Nov 4.

### Wait for done

Wait for done is a step setting under which a step whose time runs out stays current until you confirm it done.

Example: Pack gym bag has an estimate of 5 minutes with wait for done, so it runs into overtime until you confirm it done.
