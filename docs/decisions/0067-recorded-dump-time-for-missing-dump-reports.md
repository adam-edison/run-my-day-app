# DR-0067: Recorded Dump Time for Missing-Dump Reports

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

The database maintenance service writes the dumps, and the server does not (DR-0054). A service that has stopped cannot report its own missing dumps. How does the server notice that dumps have stopped?

## Considered Options

- The dump service records the time of each dump in the database
- The server reads the backup folder

## Decision Outcome

Chosen option: "The dump service records the time of each dump in the database", because the server can then report missing dumps with no access to the backup folder.

### Consequences

- Good, because an attacker who takes over the server gets no access to the backups.

## Pros and Cons of the Options

### The dump service records the time of each dump in the database

- Good, because the server keeps watching the recorded time after the dump service has stopped.

### The server reads the backup folder

- Bad, because the server would get access to the backup folder that it does not need.

## Assumptions

None.

## Sources

None.
