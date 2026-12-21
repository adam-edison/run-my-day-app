# DR-0108: The Harness Keeps Its Progress in One SQLite Database Through Node's Built-In Module

**Status:** Accepted  
**Date:** 2026-12-21

## Context and Problem Statement

The harness hands tickets to the work streams. It must remember which stream holds which ticket through a restart of the MacBook Pro. Where does the harness keep its progress?

## Considered Options

- One SQLite database file in the repository folder, through Node's built-in SQLite module
- Plain files in the repository folder

## Decision Outcome

Chosen option: "One SQLite database file in the repository folder, through Node's built-in SQLite module", because each change is saved completely or not at all, and Node already includes the module, so the harness needs no new package.

### Consequences

- Good, because a crash during a save never leaves half a change.
- Good, because git ignores the file, so it never reaches the public repository.
- Bad, because the progress exists only on the MacBook Pro.
- Bad, because a forced `git clean` that removes ignored files deletes it.
- Bad, because it cannot be read or edited in a text editor.
- Bad, because Node 24 labels its SQLite module a release candidate.

## Pros and Cons of the Options

### One SQLite database file in the repository folder, through Node's built-in SQLite module

- Good, because SQLite saves all the changes of a transaction or none of them.
- Good, because Node includes the module.
- Bad, because Node 24 labels the module a release candidate.

### Plain files in the repository folder

- Good, because a text editor can read them.
- Bad, because a crash can leave a half-written file.
- Bad, because several files must agree with each other.

## Assumptions

- A crash while writing a plain file can leave the file half written. Not found in official sources as of 2026-12-21.

## Sources

### [Atomic Commit In SQLite](https://sqlite.org/atomiccommit.html)

Retrieved 2026-12-21.

- SQLite saves all the changes of a transaction or none of them.

  > Atomic commit means that either all database changes within a single transaction occur or none of them occur.

### [SQLite | Node.js v24 Documentation](https://nodejs.org/download/release/latest-v24.x/docs/api/sqlite.html)

Retrieved 2026-12-21.

- Node includes a module for SQLite databases.

  > The `node:sqlite` module facilitates working with SQLite databases.

- Node 24 labels the module a release candidate.

  > Stability: 1.2 - Release candidate.

### [git-clean Documentation](https://git-scm.com/docs/git-clean)

Retrieved 2026-12-21.

- `git clean -x` also removes files that git ignores.

  > Don't use the standard ignore rules (see gitignore[5]), but still use the ignore rules given with -e options from the command line. This allows removing all untracked files, including build products.
