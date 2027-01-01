# Plan view

The plan view shows the blocks ahead, with the work expected in each block. In the app, it is the page "Schedule" in Plan. It shows one day or one week, with back and forward buttons, up to the end of the calendar read window. A week starts on the first day of the week in your settings. The days before today, the days after the calendar read window, and the blocks that have ended are not shown. Under the last day, a line says until when your calendar has been read.

```text
Today: Monday, Mar 2; calendar read window: 48 hours
Week view   -> Mon Mar 2 to Wed Mar 4; no forward, because the window ends in this week
Day view    -> Mon Mar 2; forward stops at Wed Mar 4, the last day read
```

The plan view also has the list "Overbooked". It shows only the overbooked blocks of 7 days: today and the 6 days after it. Each block is under its day, and a day without an overbooked block is not shown. When your calendar has been read for fewer days, you see only those days, and the line says until when it has been read. When no block is overbooked, a message says so.

```text
Today: Monday, Mar 2; calendar read window: 14 days; each block has one routine
Mon Mar 2   Errands 10:00-10:20, 32 min of work
            Evening 19:00-20:00, 15 min of work
Tue Mar 3   Reading 19:00-20:00, 10 min of work
Sun Mar 8   Garden 10:00-10:20, 25 min of work
Mon Mar 9   Cleaning 10:00-10:20, 25 min of work

Overbooked  -> Mon Mar 2   Errands, over by 12 min
               Sun Mar 8   Garden, over by 5 min
```

Each block shows its time, its length, the estimated work that fits in it, and the minutes it is overbooked by. In the app, an overbooked block shows only the minutes it is overbooked by. A block's length for the plan is its length minus its buffer. The estimated work counts only the tasks that play that day. Each block lists the routines and tasks expected in it, with their estimates, in the order they run. A task that a block would not reach before it ends is listed only in the next block it lands in. The plan follows the same placement as unscheduled tasks.

```text
Thursday
Morning 07:00-08:00  60 min
  60 min planned, overbooked by 15 min
  Stretch routine     20 min
  Prep slides         40 min
Evening 19:00-20:00  60 min
  15 min planned
  Calls routine       15 min
```

```text
Housework block, buffer 10 min: Weekday cleaning routine
Weekday cleaning routine: Vacuum Mon, Dust Tue, Mop Wed, Bathroom Thu, Windows Fri, 10 min each

Monday
Housework 09:00-10:00  50 min
  10 min planned
  Weekday cleaning routine   10 min
```

The plan counts from your tasks as they are now. It goes through the blocks in the order that they start, and assumes that you do the work that fits in each one. So a task that fits in one block is done for the later blocks, and a repeating task comes back on its next due date. A block that repeats its list shows the list again until its time is up. The minutes it is overbooked by count its list once. They count only the routines that do not fit, as blocks.md describes, and not the tasks of a task view.

A block that ends in the middle of a task shows how much of the task fits. The rest of the task is in the next block that reaches it.

```text
Monday
Errands 10:00-10:20  20 min
  20 min planned
  Buy stamps          17 min
  Return the book     3 min of 15 min
Evening 19:00-20:00  60 min
  12 min planned
  Return the book     12 min
```

A view with a limit works in the plan as it does in a run. When its minutes are up, the plan goes on to the next item of the block. The rest of the task is in the next place that has the view.

```text
Monday
Work 09:00-10:00: Errands view (limit 10 min), Email view, Errands view
  20 min planned
  Buy milk            10 min of 15 min
  Reply to Sam        5 min
  Buy milk            5 min
```

Two blocks that overlap each show work for their whole length. A block that goes on into the next day is shown on both days. A calendar event without a block is not shown.

A block that is running shows only the work that is still ahead in it, from what you have done and skipped in it on this device. The work that fits is counted against the time that is left. The length stays the length of the whole block.

```text
Housework 09:00-10:00  60 min: Vacuum 20 min, Dust 15 min, Mop 15 min
09:20  Vacuum is done, and you skip Dust
       Housework 09:00-10:00  60 min
         15 min planned
         Mop                  15 min
```

## Plan of one block

Each block has a plan of its own. It shows only that block, with the same lengths and overbooked minutes as the plan view. Every other block still counts, so a task that fits in an earlier block is not in the plan of a later block.

Week shows 7 days, starting today. Month shows 5 weeks, starting with the week of today. You can move forward by one span at a time, up to the end of the calendar read window, and back as far as today. The days after the calendar read window are not shown in Week, and you cannot choose them in Month.

Each day shows when the block starts, the work that fits in it, its length, and its routines and tasks with their estimates. When the block starts more than once on a day, the day shows each start. A day without the block says so, and today says when the block has already ended.

An overbooked start also shows the routines that do not fit, so that its numbers add up. Its time counts them too, and it shows the minutes it is overbooked by. A routine that the block does not reach is listed last, and says that it does not fit. That routine is also in the next block that reaches it. The tasks of a task view are listed only when the block reaches them. When an overbooked block is running, its work is counted against the time that is left, and the plan says so.

```text
Morning 07:00-08:00 on Thursday and Friday: Stretch routine, Work view, Calls routine
Thu   7:00   1 h 15 min of 1 h, overbooked by 15 min
             Stretch routine   20 min
             Prep slides       40 min
             Calls routine     15 min, does not fit
Fri   7:00   15 min of 1 h
             Calls routine     15 min
```

In Month, each day with the block shows the time of its work, added up for all its starts. Work that moves to a later start on the same day counts once. A day on which the block has no work shows 0 minutes. When you choose a day, you see its starts with their routines and tasks.

```text
Today: Monday, Mar 2, 8:00; calendar read window: 14 days
Errands block: Errands view, sorted by title
Buy stamps 17 min and Return the book 15 min, both due Mon; Water the plants 5 min, due Thu
Errands events, 20 min each: Mon 10:00, Wed 10:00, Thu 10:00 and 16:00, Sat 10:00

Week, Mar 2 to Mar 8
Mon Mar 2   10:00   20 min of 20 min
                    Buy stamps        17 min
                    Return the book   3 min of 15 min
Tue Mar 3   not on this day
Wed Mar 4   10:00   12 min of 20 min
                    Return the book   12 min
Thu Mar 5   10:00   5 min of 20 min
                    Water the plants  5 min
            16:00   0 min of 20 min
Fri Mar 6   not on this day
Sat Mar 7   10:00   0 min of 20 min
Sun Mar 8   not on this day
```

```text
The same block, in Month, Mar 2 to Apr 5
Mon Mar 2    20 min
Wed Mar 4    12 min
Thu Mar 5    5 min, for both starts
Sat Mar 7    0 min
Mon Mar 16   the last day that you can choose
```
