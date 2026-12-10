# DR-0068: Drizzle 0.45 Until Drizzle 1.0 Is Stable

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

The server and the devices use Drizzle ORM (DR-0038). Drizzle 0.45 is the stable release on npm, and Drizzle 1.0 is at a release candidate. Which Drizzle release does the project start on?

## Considered Options

- Drizzle 0.45
- The Drizzle 1.0 release candidate

## Decision Outcome

Chosen option: "Drizzle 0.45", because 0.45 is the stable release on npm's `latest` tag.

### Consequences

- Bad, because the project moves to Drizzle 1.0 after 1.0 ships as a stable release, and the move changes the migration folder format and the relational queries.

## Pros and Cons of the Options

### Drizzle 0.45

- Good, because the expo-sqlite web spike (DR-0016) ran on Drizzle 0.45.4.

### The Drizzle 1.0 release candidate

- Good, because version 1.0 brings the Relational Queries V2 API.
- Bad, because version 1.0 is a release candidate, not a stable release.
- Bad, because the 1.0 release candidate has not been tested on devices.

## Assumptions

None.

## Sources

### [drizzle-orm on npm](https://registry.npmjs.org/drizzle-orm)

Retrieved 2026-11-27.

- The npm tags show 0.45.4 as latest and 1.0.0-rc.6 as the release candidate.

  > "latest":"0.45.4"
  >
  > "rc":"1.0.0-rc.6"

### [Roadmap | Drizzle ORM](https://orm.drizzle.team/roadmap)

Retrieved 2026-11-27.

- Version 1.0 changes the migration folder.

  > Migrate to folder v3, remove journal

- Version 1.0 brings a new relational query API.

  > Relational Queries V2 API
