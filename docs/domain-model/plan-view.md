# Plan view

The plan view shows the blocks ahead, with the work expected in each block. It shows one day or one week, with back and forward buttons, up to the end of the calendar read window.

```text
Today: Monday, Mar 2; calendar read window: 48 hours
Week view   -> Mon Mar 2 to Sun Mar 8; no forward, because the window ends in this week
Day view    -> Mon Mar 2; forward stops at Wed Mar 4, the last day read
```

Each block shows its time, its length, the estimated work that fits in it, and the minutes it is overbooked by. A block's length for the plan is its length minus its buffer. The estimated work counts only the tasks that play that day. Each block lists the routines and tasks expected in it, with their estimates, in the order they run. A task that a block would not reach before it ends is listed only in the next block it lands in. The plan follows the same placement as unscheduled tasks.

```text
Thursday
Morning 07:00-08:00  60 min
  60 min planned, overbooked by 15 min
  Stretch routine     20 min
  Prep slides         40 min
Evening 19:00-20:00  60 min
  15 min planned
  Call bank           15 min
```

```text
Housework block, buffer 10 min: Weekday cleaning routine
Weekday cleaning routine: Vacuum Mon, Dust Tue, Mop Wed, Bathroom Thu, Windows Fri, 10 min each

Monday
Housework 09:00-10:00  50 min
  10 min planned
  Weekday cleaning routine   10 min
```
