# DR-0013: One Layer per Pull Request

**Status:** Accepted  
**Date:** 2026-11-27

## Context

The layers of Run My Day are:

- database
- server API
- core package
- screens
- service worker

Challenges:

- Every line of code must be reviewed by a human, to maintain quality and prevent architectural drift.
- Large pull requests can't be reviewed well.

## Decision

- Each pull request that adds feature behavior covers one layer of one feature.

Example: the Routines pull requests add the routines table, the routine endpoints, the routine steps in the client state, and the routine screens. Each of the four is its own pull request.

## Alternatives Considered

Vertical slices of one user story each, rejected:

- Each feature would be split into many tickets.

Example: Tasks would become separate slices for creating a task, completing a task, skipping a task, and editing a due date, each with its own ticket.

## Rationale

- Each pull request stays small enough to review.

## Consequences

- A feature works from end to end only after the pull requests for all its layers merge.

## Assumptions

None.

## Sources

### [INVEST in Good Stories, and SMART Tasks - XP123](https://xp123.com/invest-in-good-stories-and-smart-tasks/)

Retrieved 2026-11-27.

- A vertical slice builds one user story in every layer it needs.

  > We want to give the customer the essence of the whole cake, and the best way is to slice vertically through the layers.

### [Small CLs | eng-practices](https://google.github.io/eng-practices/review/developer/small-cls.html)

Retrieved 2026-11-27.

- Large pull requests can't be reviewed well.

  > With large changes, reviewers and authors tend to get frustrated by large volumes of detailed commentary shifting back and forth—sometimes to the point where important points get missed or dropped.

- Small pull requests are easier to review.

  > It’s easier for a reviewer to find five minutes several times to review small CLs than to set aside a 30 minute block to review one large CL.
