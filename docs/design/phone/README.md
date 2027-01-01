# Phone design

This folder holds the approved phone design of every screen (#162). The desktop design waits for #522.

## Folder contents

- `index.html` is a clickable mockup of the whole app. Open it in a browser and press anything.
  - The buttons beside the phone show the dark theme, a running routine, a step that needs more time
    than its block has left, a routine on another device, music, and offline.
  - They also show how pages look while loading, after a failure, with nothing in them, and with
    problems.
- `screenshots/` has one light and one dark picture of each screen, at 393 by 659 pixels.
- `tokens.json` has the colors of both themes, the corner radius, and the row height.
  - `raised` has the colors inside menus, dialogs, sheets, and drawers.
  - `labels` has the 20 colors of categories and tags.

The mockup shows how the app looks and where each control is. `docs/domain-model/` decides what the
app does. When the two disagree, the domain model is right. The names, times, and numbers in the
mockup are samples.

## Rules

### One question for each screen

- Each screen answers one question, and its details are one tap away.
- A row in a list shows its name and one more detail. A row of a track also shows its length,
  and each value that the filter or the sort uses, such as "Lumen Trio · 118 BPM".
- The task page is different: it shows the task's main fields at the top, above the steps. Rarely
  changed settings are on the Task settings page, in the three-dot menu.
- Notes and comments have their own page. The Notes row on the task page shows how many comments
  there are.
- Every header in notes and comments has an arrow on its left, and starts expanded. Notes and
  Comments each have an icon in their bar that collapses or expands all of their headers.
- Home shows what runs now and what comes next. The whole day has its own page.
- The run screen always shows the countdown and every button. "Open the step" opens the page of the
  step that runs. When the step needs more time than is left, a line above the countdown says so.
- While a routine runs on another device, a bar above the bottom bar shows its name and "Run here"
  on every page. It shows no step and no time. Pressing "Run here" moves the run to this device. The bar also
  shows for a block whose event is on while the running device is off.
- Each paused run has a bar of its own below it, the newest first. That bar says "paused on another
  device". "Run here" runs that routine on this device, and the other runs wait as paused. More than
  three bars scroll.
- The window "Waiting" lists each step in the background. The name and the time left are on one line.
  "Done", "Skip", and the button that adds time are below them.
- When a run waits for a step in the background, its page looks like the page of every other step,
  and says "Running in the background" below the name. You cannot pause a step in the background, so
  the page has no "Pause", and its menu has no "Pause for a set time".

### Look

- Corners have a radius of 4 pixels. The top corners of a bottom sheet have 8, and a checkbox has 3.
- Nothing uses a pill shape.
- Lists go from edge to edge, without cards and without background glows.
- Every second row has a light stripe. Progress and Trophies have no stripes.
- A category header stays at the top of the list while its rows scroll.
- Color shows what runs now, what is late or overbooked, a priority, a category, a tag, and the main
  button of a screen.
  - Switches, progress bars, and charts use the accent color. Buttons that delete are red.
- The dark theme is neutral gray, and never black.

### Where things are

- The bottom bar has Home, Plan, the + button, Progress, and Music.
- Home, Plan, Progress, and Music each remember the page that you left. When you press one of them in the
  bottom bar, you see that page again.
  - For example, you are on a step. You press Music, add a sound in Sounds, and press Plan. You then see
    the same step, at the place where you left it.
  - Back on the phone or in the browser also works. You are on a step, and you open Sounds. When you go
    Back, you see the step again.
  - When you press the one that you are already in, you see the list that you came from. For example, you
    open a task in Tasks, and then a step. When you press Plan there, you see Tasks.
    When you opened the page in another way, such as by its address, you see the first page of that part.
  - A page belongs to the part that you opened it from. For example, you open a block from Home. Home
    stays lit, and pressing Home later shows that block again.
  - A new item always opens in Plan. For example, you are in Library, and you add a task with "Add and
    open". You see the task, and Plan is lit. When you press Music, you see Library again.
  - Settings is never remembered. When you press Plan in Settings, you see the last page of Plan.
  - The page of a running routine is never remembered either. You see the page that you opened it from
    instead, such as Routines, and the routine keeps running.
  - The app asks "Leave without your unsaved changes?" before you go from a page with an error, such as
    a task without a name. "Keep editing" stays on the page. "Leave without them" goes on, and the page
    later shows what was saved.
  - Undo and Redo forget their changes when you go to another part.
  - The app still remembers these pages after you reload it, or close it and open it again. For example,
    you close the app on a step. The next day, you open it on Home. You press Plan, and you see the step.
    The page then starts at its top.
  - When you sign out, the app forgets these pages.
  - The arrow at the top left still goes one level up, such as from a step to its task. It also does
    this when you came back to the step from Music.
- Plan has Schedule, Routines, Blocks, Tasks, and Notes. Only the pictures of Schedule and Blocks show
  Schedule in the upper bar. The other pictures are older.
- Progress has Progress, Reports, Trophies, History, and Metrics.
- Music has Library, Playlists, and Sounds. Library shows tracks, artists, albums, or genres. Sounds
  shows your own sound files, which never show in Library.
- History shows each run as one row, with an arrow after its name. Pressing the row opens or closes it.
  - A run says "Complete", "Stopped", or "In progress". A skipped step or task says "Skipped".
  - A block is one row too, with its routines and tasks inside. It says "Ended" or "In progress". A
    block that starts again has a new row.
  - Sleep has no steps, so its row shows the time from its start to its end, such as "Ended, 8 h".
  - The run of a routine opens to its tasks. A task opens to its sets, rounds, and steps, all at once.
    A task with one step opens to that step, also when both have the same name.
  - Each level is 15 pixels further to the right, and has a thin vertical line like a step group. A row inside a run has no time of day.
  - Pressing a step opens its details, with the total time paused and added.
  - A search shows only the matching steps of a run, with the rows around them.
- The + button adds a task, a routine, or a block from any page. When you close the window, the app
  opens the list with the last item that you added, and highlights that item.
  - The window starts with Block on Home and on the Blocks page, and with Routine on the Routines
    page. On every other page it starts with Task, except on the page of one task.
  - The highlight goes away after 5 seconds. A search in that list is cleared.
  - A new task that matches the open view shows in that view. Any other new task shows in "All tasks".
  - A filter that you did not save stays, also when it hides the new task.
  - Home has the button "Add a block" on a day with nothing planned.
  - On the page of one task, it adds a step, a step group, or a task.
- In a window that adds an item, Enter adds it and keeps the window open. The field is then empty and
  has the cursor, and a line says what was added last. The X closes the window and drops what you
  typed. Pressing outside the window also closes it.
  - The "Add" button of the + window does the same as Enter. In the windows for a new playlist, a new
    category, and a new tag, the button adds the item and closes the window.
  - Enter does the same in the picker of a routine. Pressing a row there adds it and closes the picker.
- A page's less common actions are in its three-dot menu.
- The run page has a "Voice" row at the bottom until the voice is on the device. It shows how much is
  downloaded, or a "Try again" button after a failed download.
  - The row then changes to "Announcements", and shows how many are prepared. It goes away when all
    announcements are prepared, or when their space is full.
- Settings has the page "Announcements". It shows the download of the voice, and how many
  announcements are prepared, with the same progress bar as the scan of the music library. It always
  shows both, also when no announcement is prepared yet.
  - Between "Voice" and "Prepared" is "Voice volume". Its slider goes from 0% to 100%. The play
    button next to it says a short sentence at that volume, also before the voice is downloaded.
  - "Voice" and "Prepared" also show how much space each of them uses.
  - Below them, "Space used" shows how much space the voice and the announcements use together.
  - "Space limit" opens a dialog with the limit. The limit includes the voice. The minus and plus
    buttons change it by 100 MB, and you can also type it. The lowest limit is 400 MB. The
    highest limit is the space that the browser allows, and the dialog shows it.
  - From 1,000 MB, every size on the page is in GB, such as "1.2 GB".
  - When the space is full, "Prepared" shows a count such as "5,000 of 5,310, 250 MB", without a
    progress bar. A note below the rows says which announcements the app keeps.
  - Below these rows is the switch "When free time starts".
  - Below that is the default sound, which plays when the voice is unavailable. Its slider sets the volume,
    from 0% to 100%.
  - Then come the "Built-in sounds". Pressing a name picks that sound, and a check mark shows it.
    The play button only plays the sound.
  - The last part is "Your own sound, only on this device". "Choose a file" opens the files of the
    device. The chosen file then has a row like the other sounds, and is picked.
  - Only the first 6 seconds of a longer file play, with a fade-out in the last second.
  - A message says when the file is not a sound. The sound that was picked before stays.
- "Blocks calendars" in the Calendar settings opens a sheet with all your Google calendars. Each one has
  a checkbox, and pressing it saves at once. The sheet stays open until you close it.
  - The row shows the name of the calendar when you chose one, a count such as "2 calendars" when you
    chose more, and "Choose calendars" when you chose none.
  - Below this row, each chosen calendar has its own row with the time when it was last read.
  - A chosen calendar that is gone from Google stays in the sheet, last, with "No longer in Google",
    until you remove it. A note at the top of the page says so too.
- The page of a step has the row "Sounds and vibrations" below "When it starts". It shows what plays, in
  its order, and opens a page with the list. The row is hidden while "When it starts" is off.
  - Each row of the list moves by dragging, and has an X that removes it. A sound also has a play button.
  - "Add a sound" opens a window with your own sounds, a row that opens a search of the tracks in the
    Library, and the "Built-in sounds".
  - The row "Announcement" is the spoken name of the step. "Add the announcement" shows only while the
    list has no announcement.
- Each row on the Sounds page has a play button and a menu with "Rename", "Choose another file", and
  "Remove". A sound whose file is not on this device shows "Not on this device" and "Choose a file".
- A message, such as "Not saved", has its own row at the bottom of the page, above the run bar and
  every other bar. It never covers a field.
- Holding a task in the task list, or right-clicking it, opens a sheet with date choices and Archive.
  - Undo and Redo for these changes are in the line with the view name, left of the search button.
- While music plays, every page has a music bar above the bottom bar. It has a space for the image of
  the track, the title, the artist, a slider, and buttons for previous, pause, and next. During a run,
  the music bar is above the bar of the running step.
  - The image is a music note until #915.
  - Pressing the image, the title, or the artist opens Track details of the track that plays.
  - While the app speaks, every button that plays, pauses, or changes the music is gray and does
    nothing. This includes the slider, and the play buttons on the Music pages. With "Pause the
    music", the music bar then shows the play button.
  - Only the pictures of Home, the Music pages, the run screen, and the Calendar settings show this
    music bar. The other pictures still show an older bar of the running step, with a music icon.
- A track in the Library has a + button on its left, which adds it to a playlist, and a play button on
  its right. While the track plays, the play button is a pause button.
  - While a routine runs, pressing a play button in the Library, in a list in it, or in a playlist
    plays nothing. A message at the bottom says: "You can't play music from the library while a
    routine is running." While the routine is paused, the play buttons work again.
  - The track that plays now still has its pause button.
- A step and a routine always have a music setting. It is "What is already playing" at first. You can
  change it to "No music" or a playlist, and on a step also to one track.
  - A step with a playlist shows "Start" and "When the playlist ends". A step with one track shows
    only "When the track ends".
  - The Music page of every routine also shows "During announcements", with "Lower the music" and
    "Pause the music". "Lower it to" shows only with "Lower the music". The switch "Rewind after
    announcements" always shows. With it, the music rewinds by the length of the announcement.
  - The Music page shows the other settings only when the routine has a playlist.
- Pressing a track in the Library opens Track details. Holding it or right-clicking it does the same.
  - Until #761, Track details only shows the values, as text without boxes and without Save. It also
    shows the album artist, the disc number, the track number, the length, and the date added.
  - Track details also shows how many times the track has played, and the day it last played. These two
    values are always text.
- A track has a red warning icon on the left of its length when its file is missing on this device.
  A playlist, the Library, and the list of sounds of a step show it. The title keeps its normal color.
- A task view in a routine is one row, with the time of its tasks up to the limit of the view.
  Pressing the row opens the Tasks page with that view chosen (#705). The plan of a view waits for its
  own design (#961).
- The limit belongs to the view, not to its place in a routine or a block. The menu of a view that you
  made has it below Filter and Sort (#705).
  - A limit is a number of tasks or minutes, never a number of steps.
  - The limit counts for one run. The page shows every task once, in the same colors, in up to four
    parts. "Longer than the limit" has the tasks that need more time than the whole limit. "Within the
    limit" has the tasks that fit now, with the part of the limit that they use, such as "10 of 15
    min". "After the limit" has the other tasks of now. "Not due yet" has the other tasks that are due
    after today.
  - With a limit of minutes, each task shows its minutes below its due date. A task without a due date
    shows only its minutes.
  - The list starts with "Longer than the limit". Below such a task is a row for each step that is
    longer than the limit, with its time in red. Pressing the row opens the step. A step with the same
    name as its task has no row. One button raises the limit to the longest of these tasks, such as
    "Raise limit to 23 min".
  - Each row of a step has a "Split" button. It opens a sheet that already has as many equal steps as
    the limit needs, each with a name and a length to change. Undo joins them again.
  - The page of every step that is not Done has "Split" too, below "Start this step now". After the
    split, you see the page of the task with the new steps.
  - The arrows in the sheet change the number of steps. The lengths are then equal again, and the
    names that you typed stay. A length over the limit is red.
  - A routine marks the row of such a view in red, such as "1 step won't fit" (#705).
- Starting a routine by hand asks first when a step won't fit, with "Start anyway" and "Fix it"
  (#971). The question has only the step, its time, and the limit, such as "Run the cleaner": 15 min,
  limit 10 min. "Fix it" opens the view. A run that the calendar starts never asks.
- A step can need more time than its view has left. The run screen then says so above the countdown,
  such as "Kitchen care ends in 10 min, this needs 15 min". "Open the step" is below the buttons (#705).
  A block shows the same line.
- When the time of the view is up, the step stops. A message above the row of the next step says so,
  such as: Stopped "Run the cleaner" after 10 min, 5 min left.
- The list of steps shows such a step with a pause icon and the word "stopped".
- The last page of a run says "Run completed". Below the button, "Not finished" lists each step that a
  view stopped, with the time that it has left (#705). "Did not play" lists each skipped step (#940).
- "Skipped" is a built-in view (#972). Each row shows the reason in the place of the date: "Skipped by
  you", "The view's time was up", or "The block ended". You never put a task in it or take one out.
- Steps move by dragging. They have no up and down buttons.
- A step dropped anywhere on a group goes into the group. The group has an outline during the drag.
- A row of the step list only shows its step. Pressing the row opens the step editor, which is a page
  of its own. A step group has the same kind of page.
- The form of the + button has no boxes. Each value is an icon with text, two on a line, and "Add" is
  the only solid button.
  - A value is gray until it is chosen. A long value takes its own line and wraps, and is never cut
    off.
  - It always shows Date, Repeat, Status, Priority, Category, and Tags.
- Each category and tag has one of 20 colors, which are Todoist's colors with some shades adjusted.
  You choose the color where you add or edit it. A new one starts with a random color.
  - The color is on an icon next to the name, a folder for a category and a tag for a tag. The name
    keeps the text color, and there are 8 pixels between them.
- Category and tags are separate fields. Each has its own row on the task page, and each row opens a
  full page with a search box, like the picker of a routine.
- A filter lists its categories or tags one below another, each with its icon and name, as on a task.
  They have no border. Pressing one removes it, and a small ✕ on its right shows that. The "Add"
  button is on the line above them, to the right of the condition, such as "is any of".
- Categories and Tags each have a page to add, order, edit, and delete them. It opens from the
  picker and from Settings. The "Choose a view" drawer can order, edit, and delete them too.
- Every list of nested tags has expand and collapse arrows, and a button for all of them.
- A tag moves by dragging, from any level to any other level. The tag follows the finger, the other
  tags make room for it, and it is indented to the level it goes to.
  - Moving left or right between two tags changes the level.
  - Held over a tag, it settles underneath as the first tag inside it, and that tag has an outline.
  - Its nested tags are hidden during the drag, and move with it.
- A task view sorted by Manual shows a six-dot handle at the left of each task. The other views have
  no handles.
- Every calendar that chooses a date has a small arrow after its month and year, such as "December 2026".
  Pressing the month and year opens "Choose a year", a sheet with the year of the calendar, the 5 years
  before it, and the 5 years after it. Pressing a year opens its months, and pressing a month shows that
  month in the calendar.
  - The year of the calendar has a check mark. Its month has one only in the list of that year. You see
    every year and every month without scrolling.
  - Closing either sheet leaves the calendar as it was. The chosen date never changes here.
  - Only the pictures of the due date, of its time zone, and of these two sheets show the arrow. The
    other pictures of a calendar are older.
- On the Due page, the date field and the time field each have an X that clears the field. An empty field
  has no X. In the time field, the X is on the left of the clock icon, which opens the
  clock. The clock icon never moves, so you do not press the X by mistake.
  - The clock icon looks like a button, with a filled background and a border. The X has neither.
  - You can type a time in a short form, such as 930, 134p, or 8a. When you leave the field, it shows the
    full time, such as 09:30, 13:34, or 08:00.
- The three-dot menu of a block has Plan, which opens the plan of that block. It looks like the
  plan of a task view, with the name of the block at the top.
  - It has Week and Month, and opens on Week. It has no Year, because the calendar is read at most 90
    days ahead.
  - Week shows when the block starts on each day, and its routines and tasks with their times. Month
    shows the time that its work takes on each day. Pressing a day shows its routines and tasks below.
  - A day shows the time that the work takes and the time that the block has, such as "1 h 42 min of
    1 h 50 min". An overbooked day also shows "over by 12 min" above that, and its time in Month is red.
  - A task that the block starts but does not finish shows both times, such as "3 min of 15 min".
  - A day without the block says "Not on this day". Today says "Ended" after the block has ended.
  - Under the last day, a line says until when the calendar has been read.
- Schedule shows the blocks ahead, with the work expected in each (#637). Its sample day has a block
  every half hour.
  - It has Day and Week, and opens on today in Day. Day lists the routines and tasks under each block.
    Week shows only the blocks. Pressing a block opens its page.
  - A block shows the time that its work takes and the time that it has, such as "24 min of 30 min". An
    overbooked block shows "over by 7 min" in its place.
  - A task that a block starts but does not finish shows both times, such as "3 min of 15 min". The rest
    is in the next block that plays it.
  - A block that has ended is not listed. The block that runs now has the color of what runs now.
  - Under the last day, a line says until when the calendar has been read.
  - "Overbooked" lists only the overbooked blocks, under their days.
    - It shows today and the 6 days after it. A day without an overbooked block is not listed.
    - Without an overbooked block, a message says "No block has too much work in the next 7 days."
    - When the calendar has been read for fewer days, the line under the last day says until when. The
      message is then "No block has too much work."
  - "Unscheduled" lists the tasks that no block reaches before their due date, under the reason.
  - "Overbooked", "Unscheduled", and the plan of one block each have their own ticket.
- The three-dot menu of a view that you made has Plan, which opens the plan of that view (#961). The
  other views do not have it.
  - The plan shows whether the tasks of the view work together as a schedule. It has Week, Month, and
    Year, and opens the one that fits how most of the tasks repeat.
  - Month is a calendar of 5 weeks, and Year has 12 months. Each day or month shows its total time,
    and one with more work is darker. Pressing it shows its tasks below. These times use the short
    units "h" and "m", such as "1 h 40 m".
  - Both dates at the top always show their year.
  - Week has each day on the left, with its total time, and its tasks beside it. Today has the color
    of what runs now.
  - In Year, each task of a month is listed once, with the time that it takes in that month. Below its
    name is how that time adds up, such as "4 times, 20 min each".
  - An overdue task is on today, and looks like every other task. Tasks without a due date are at
    the end, under "Any day". Pressing a task opens it.

## Parts that wait for a rule

These parts show an open ticket that changes the domain model first. Build each one only with its
ticket.

- Notes that are not tasks: #62
- Categories and tags on routines: #581
- Saving track details in the music file: #761

## Not designed yet

The domain model has these rules, but the mockup has no place for them. The ticket that builds one
draws it first, and shows the drawing to the developer with its plan.

- Undoing the last done or skip during a run
- Sending a task to the background, and "Start a timer"
- The sound mode, and the return reminder after an appointment
- The start date of a task
- Archiving a past run in History: #569
