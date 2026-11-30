# DR-0052: Activity Log and Computed Values

**Status:** Accepted  
**Date:** 2026-11-29

## Context

The activity log records each event in Run My Day, with its time, its item, and the old and new values of each field that changed. The domain model lists every event that the activity log records, such as every step status change, every task status change, each due date move, each definition edit, each metric entry change, and each undo.

Each metric entry is its own item, with its value and time.

Values that features show:

- A task's skip count, completion count, and last completion time.
- A step's learned estimate, from the real times of its latest 5 completed loops.
- A progression's or habit's highest level reached.
- A habit's streak and percentage of passing days.
- A progression's run count toward a level.
- Reports with an average or a total over any window.

A day's result follows from the definition version that applied that day and the metric entries inside that day's window. Editing a past metric entry changes the result of every day with a window that contains the entry. Later level moves and achievements are then judged again.

Activity log volume per user:

- Typical use records about 357 events a day, about 30 MB a year on the server.
- 1,000 tasks a day records about 6,390 events a day, about 540 MB a year on the server.
- A hosted server with 1,000 typical users grows by about 30 GB a year.

Todoist's activity log is one log for projects, tasks, sections, and comments. Each event has an object type, an object ID, an event type, an event date, and extra data with old and new values, such as `due_date` and `last_due_date`.

Example: at 07:30 the block ends while "Pack gym bag" runs. The activity log records the step's status change from Current to Interrupted, with 180 seconds elapsed.

## Decision

- The activity log is one table for every user and every item type.
- Each activity log row has typed columns for the user ID, the event time, the item type, the item ID, and the event type.
- Each activity log row has one JSON column with the old and new values of each field that changed.
- A Zod schema for each event type checks the JSON column before each write.
- Metric entries are their own table with typed columns.
- These values are fields on their item, updated by the item's own events:
  - a task's skip count, completion count, and last completion time
  - a step's latest 5 loop real times and its learned estimate
  - a progression's or habit's highest level reached
- Every other value is computed when it is read, from the activity log, the metric entries, and the definition versions.
- Editing a definition creates a new version from the moment of the edit.
- Devices keep the latest 90 days of the activity log and of metric entries.
- A value that needs data older than 90 days is computed on the server and sent to the device.
- A device can cache a computed value together with its inputs, and computes it again only when an input changes.
- The activity log is not partitioned.
- Partitioning the activity log by time is considered again when the table grows larger than the server's memory.

Example: on Nov 13 you remove a 16 oz entry from Nov 3. The metric entries table loses the row, and the activity log records the removal with the old value. The device's cached streak has the Nov 3 entry as an input, so the device computes the streak again: 9 days in place of 12.

## Alternatives Considered

One table for each item type, rejected:

- Each new event type needs a migration on the server and on the device.
- A timeline across item types needs a UNION across about 7 tables.
- Each table needs its own row-level security policy and its own sync mapping.

One event log with every field in JSON, rejected:

- PostgreSQL does not check the structure of a JSON document.
- Each filter on a JSON key needs its own expression index.
- Queries on JSON keys differ between PostgreSQL and SQLite.

One table or one schema for each user, rejected:

- DR-0029 puts a user ID column and row-level security on shared tables.
- Each migration would run once for each user.

Stored totals for streaks, windows, and reports, rejected:

- Reports use averages, totals, and windows that are chosen when the report is read.
- A stored total would have to be judged again after each edit to a past metric entry.

Computing every value when it is read, rejected:

- A skip count or a learned estimate would read the activity log on every display.

Keeping every metric entry or the whole activity log on the device, rejected:

- Device storage would grow without limit.
- The first sync on a new device would download every past year.

Partitioning from the start, rejected:

- Partitioning is worthwhile only when a table would otherwise be very large.
- Drizzle cannot declare partitions.

## Rationale

- One table serves timelines across item types with one query.
- The typed columns serve filters by user, item, event type, and time, with the same queries on PostgreSQL and SQLite.
- A new event type needs a Zod schema, not a migration.
- One row-level security policy and one sync mapping cover the whole activity log.
- A field on its item serves each value that one item's events update.
- Computing on read serves any window and any report.
- A cache with its inputs limits recomputation to values with changed inputs.

## Consequences

- PostgreSQL does not check the JSON column. Only the Zod schema checks it.
- Old activity log rows keep the JSON shape they were written with. Code that reads them handles each shape, or a script rewrites the old rows.
- A streak or a report over more than 90 days needs the server. Offline, the device shows the last cached value.
- A metric entry older than 90 days can be edited only online.
- An undo of a level move also updates the highest level reached.
- A hosted server with 1,000 typical users would reach the size of a small server's memory within about a year.

## Assumptions

- Typical use is 40 tasks a day with 4 steps each, and heavy use is 1,000 tasks a day with 3 steps each. Not found in official sources as of 2026-11-29.
- An activity log row in PostgreSQL takes about 230 bytes, including two indexes. Not found in official sources as of 2026-11-29.
- Caching a computed value with its inputs and computing it again only when an input changes keeps the value correct. Not found in official sources as of 2026-11-29.

## Sources

### [Activity | Todoist API v1](https://developer.todoist.com/api/v1/activity.md)

Retrieved 2026-11-29.

- Each event has extra data with the item's name or content and old and new values.

  > This object contains at least the `name` of the project, or the `content` of an item or comment, …

- Task update events cover only some fields.

  > Items updated (only changes to `content`, `description`, `due_date` and `responsible_uid`)

### [JSON Types | PostgreSQL](https://www.postgresql.org/docs/current/datatype-json.html)

Retrieved 2026-11-29.

- JSON documents should have a somewhat fixed structure.

  > However, even for applications where maximal flexibility is desired, it is still recommended that JSON documents have a somewhat fixed structure.

### [Table Partitioning | PostgreSQL](https://www.postgresql.org/docs/current/ddl-partitioning.html)

Retrieved 2026-11-29.

- Partitioning is worthwhile only for a very large table.

  > These benefits will normally be worthwhile only when a table would otherwise be very large.

- A table benefits from partitioning when it is larger than the server's memory.

  > The exact point at which a table will benefit from partitioning depends on the application, although a rule of thumb is that the size of the table should exceed the physical memory of the database server.

### [Multicolumn Indexes | PostgreSQL](https://www.postgresql.org/docs/current/indexes-multicolumn.html)

Retrieved 2026-11-29.

- An index that starts with the user ID serves reads for one user.

  > A multicolumn B-tree index can be used with query conditions that involve any subset of the index's columns, but the index is most efficient when there are constraints on the leading (leftmost) columns.

### [Feature Request: Postgres Table Partition Support (drizzle-orm#2854)](https://github.com/drizzle-team/drizzle-orm/issues/2854)

Retrieved 2026-11-29.

- Drizzle cannot declare partitions.

  > [FEATURE]: Postgres Table Partition Support
