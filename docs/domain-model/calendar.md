# Calendar

You can connect Google Calendar in its own step after sign-in. The connection is optional. Without it, blocks do not run automatically. The connect step asks Google only for permission to read calendar events and the list of your calendars.

Run My Day reads the calendar and never changes it. It reads events from 48 hours back to a set number of days ahead. How many days ahead is a setting: 2 days by default, at least 2 days, at most 90 days. Disconnecting Google Calendar keeps this setting. The server reads only while you are signed in on at least one device, so signing out everywhere stops every read. A failed read keeps the events from the last good read. Choosing another blocks calendar removes the events of the earlier one.

Each connected calendar is a blocks calendar or an appointments calendar. An event on a blocks calendar starts a block. An event on an appointments calendar is an appointment, such as a dentist visit. Run My Day warns you before each appointment. An appointment always pauses whatever is running. The warning times are a setting in your app settings, a list of times before the appointment, 10 minutes and 5 minutes by default.

An appointment that overlaps a block takes its time out of the block, so the block has less room for work.

```text
Workout block   09:00 ------------------------------ 10:00   (60 min)
Dentist                     09:30 -------- 09:45
room for work:  45 min
```

A block's start and end times are the start and end times of its event as last read. A calendar change has no rules of its own: the block start and block end rules apply to the event as it now reads. A new end time moves the block's end. A deleted event ends its block. An event renamed to another block's title ends the first block and starts the other.

When an event is extended past the current time after its block ended, the block starts again. The run continues from the point where the block ended, and an interrupted step resumes with its elapsed time.

```text
Workout block 09:00-10:00
10:00  block ends during Squats, 3 of 5 min elapsed
10:05  you move the event's end to 10:30
       Workout block runs again, Squats resumes at 3 min elapsed
```
