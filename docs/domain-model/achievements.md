# Achievement

An achievement is a reached goal or a level move up in a progression or a habit. A goal becomes an achievement when its conditions pass. A move up becomes an achievement only the first time it reaches that level.

```text
Nov 1   L2 -> L3   achievement "Reached L3"
Nov 10  L3 -> L2   (move down)
Nov 20  L2 -> L3   no new achievement; L3 is already the highest level reached
```

Level moves, reached goals, and new achievements are announced at the start of a block. A setting in your app settings chooses which block: the first block of the day or the last block of the day, the last by default.

```text
overnight: water habit L2 -> L3, achievement "Reached L3"
Morning 07:00, Evening 19:00, setting: last block of the day
19:00  "Starting Evening Block." then "Water reached level 3."
```

Level moves, reached goals, and new achievements are announced:

- when the step that met the condition ends, for a condition judged when a step ends
- at the first block start after a set time, for a condition judged at the start of the next day. The time is a setting in your app settings, 12:00 by default.

Every level move, reached goal, and achievement is also shown in the app.

```text
07:40  you finish "Run 5k"; your total reaches 100 km
       -> "Goal reached: run 100 km"
Tue    the water habit passes its 12th day
Wed 12:30  "Lunch" starts, the first block after 12:00
       -> "Water reached level 3."
```

Each achievement has a trophy image. An achievement shows the conditions that were met, the metric entries and daily results that met them, and the level or goal as it was when reached.

Run My Day ships built-in goals with fixed conditions, such as a 30-day streak. A reached built-in goal becomes an achievement in the same way as your own goals.

