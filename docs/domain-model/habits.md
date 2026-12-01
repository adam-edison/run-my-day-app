# Habit

A habit tracks a metric for unplanned behavior, logged after the fact. You log it when it happens, such as logging 24 oz each time you finish a water bottle. A habit's metric values come from free entries and from steps. A habit creates no tasks. A habit updates automatically from metric values. You never tick off a habit directly.

A habit can have nudges: announcements during the day that compare your progress with the active level's condition, such as "30 of 60 oz, and it's 3 pm". Each habit has a nudge frequency setting, which can be never.

A habit can have levels. Each level has its own condition, and move-up and move-down conditions move the habit up or down automatically. For example, a water habit starts with the condition "60 oz or more in any 1 day". After 7 days in a row that meet the condition, it moves to 70 oz, then 80 oz, then 100 oz, which is the top level. Habit levels follow the same rules as progression levels: move-down conditions are optional, the top level has no move-up conditions, and the bottom level has no move-down conditions. A habit level's number is its position. Goals and conditions point at a habit level itself, never at its number.

A habit level's condition is a metric condition over a sliding window of N days, weeks, months, or years, such as "gym 3 times in any 7 days". Each habit level sets its own condition, including its own window. For example, a gym habit's level 1 is "gym 3 times in any 7 days", and its level 2 is "gym 12 times in any 30 days".

Each day passes or misses, based on the window that ends that day. A day or another period counts as passed or missed only once it is finished. The current period is shown as in progress and never counts as a miss. A finished period with no entries is missed, and the miss allowance applies to it like any other miss. The streak is the number of passing days in a row. The percentages are the share of passing days.

A habit shows:

- its current streak
- the percentage of successful days this week, this month, and this year

A level change never breaks a streak. Each habit has a miss allowance: a number of missed days allowed in a window, such as 1 per 7 days, without breaking the streak. The allowance is 0 by default. A missed day beyond the allowance breaks the streak. A missed day within the allowance keeps the streak but does not add to it.

```text
Water habit, miss allowance 1 per 7 days
Day 1-20  passed        -> streak 20
Day 21    missed        -> streak 20 (1 miss in 7 days)
Day 22    passed        -> streak 21
Day 24    missed        -> 2 misses in 7 days -> streak 0
```

A habit never finishes. Archiving a habit stops tracking. Unarchiving it shows all its past results again, because Run My Day keeps its metric entries.

