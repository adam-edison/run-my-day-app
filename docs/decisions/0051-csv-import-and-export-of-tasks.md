# DR-0051: CSV Import and Export of Tasks

**Status:** Accepted  
**Date:** 2026-11-29

## Context

Users move tasks into Run My Day from other task apps, and out of it to other tools. AI tools can import tasks for the user. Some users do not use AI tools, for privacy reasons.

Repeats are not imported from or exported to calendars as RRULE text.

Example: a user exports a list of tasks from another task app as a CSV file. The user imports the file, and each row becomes a task in Run My Day.

## Decision

- Run My Day imports tasks from a CSV file.
- Run My Day exports tasks to a CSV file.
- AI tools can also import tasks for the user.

Example: a user exports all tasks from Run My Day to a CSV file. The user opens the file in another tool.

## Alternatives Considered

Import through AI tools only, rejected:

- Users who avoid AI tools for privacy reasons would have no way to import tasks.

## Rationale

- A CSV file works without AI tools.
- Export lets users take their tasks out of Run My Day.

## Consequences

- The CSV columns must be defined, including how a repeat is written in a column.

## Assumptions

None.

## Sources

None.
