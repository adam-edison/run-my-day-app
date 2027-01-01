# Calendar

You can connect Google Calendar in its own step after sign-in. The connection is optional. Without it, blocks do not run automatically. The connect step asks Google only for permission to read calendar events and the list of your calendars.

Run My Day reads the calendar and never changes it. It reads events from 48 hours back to a set number of days ahead. How many days ahead is a setting: 14 days by default, at least 2 days, at most 90 days. Disconnecting Google Calendar keeps this setting. The app follows a changed, new, or deleted event on every page, and you never need to open Home for it. It reads the calendar when you open the app and when you return to it. It also does so when you open another page, unless it read the calendar less than a minute ago. While the app stays open on one page, the server tells it about each change that it notices. The server reads only while you are signed in on at least one device, so signing out everywhere stops every read. A failed read keeps the events from the last good read.

You can choose any number of blocks calendars, also none. An event on any of them starts its block. Removing one removes only its events.

Each blocks calendar is read on its own. When one cannot be read, its events from its last good read stay, and the others still get their new events. Settings shows when each one was last read.

```text
blocks calendars: Family and Workouts
10:42  both are read
10:47  Family is read, Workouts cannot be read
       Family shows its new events, last read at 10:47
       Workouts shows its events of 10:42, last read at 10:42
```

The same event can be on two blocks calendars, such as when you invite one calendar to an event of the other. It then shows once, and starts its block once. When the two copies differ, the copy that was read last counts. A copy without a title counts only when no copy has a title.

Events that overlap follow the same rules, whether they are on one calendar or on two.

A blocks calendar that you delete in Google stays chosen until you remove it in Settings.

The page of the whole day can move to any day. Each move reads that day from the calendar right then, also outside these days. The read fails when one of your blocks calendars cannot be read. A day that the last good read of every blocks calendar covers then shows its events from those reads. Any other day says that it could not be loaded.

```text
days ahead: 2
Wed 8:00  the calendar is read up to Fri 8:00
          Dentist is on Fri at 14:00
you move to Friday  -> Friday is read right then, and Dentist shows
```

An event shows on every day that it is on. A day starts at "day starts at". Each of those days shows the event with its real start time and its whole length, or as done once it has ended.

```text
day starts at 04:00
Sleep   Fri 02:00 -> Fri 11:00
Thursday   2:00  Sleep   done
Friday     2:00  Sleep   done
```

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
