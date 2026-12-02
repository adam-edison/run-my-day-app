# DR-0015: GitHub Issues and OpenSpec Changes for Work Tracking

**Status:** Accepted  
**Date:** 2026-11-27

## Context

Challenges:

- Work needs an order, and a record of which pull request did what.
- Behavior must be planned and reviewed before code is written.
- Each work item must be listed in one place only.

Tools:

- GitHub Issues and a GitHub Project board order the work.
- OpenSpec has the feature specs and the changes to them.

## Decision

Board:

- A milestone groups the parent issues for a release, such as Alpha 1.
- One parent issue covers one feature, or the walking skeleton.
- The order of parent issues is set by hand on the GitHub Project board.

Requirements:

- The parent issue has a title and the path of the feature's domain model file. It copies no requirements.
- The OpenSpec change's proposal turns the domain model file into requirements and lists the parent issue as its source.
- The OpenSpec change, and then the feature spec, have the current requirements.

OpenSpec changes:

- Each feature is built through one OpenSpec change.
- The change's proposal, design, and spec changes are reviewed before any code is written.
- The change's task list is the only list of work items for that feature.
- The task list is grouped by pull request. Each group is one pull request.
- Each apply run builds one group, then opens one pull request.
- Each pull request links the parent issue and the group it completes.
- The change is archived after its last pull request merges. Archiving adds its spec changes to the feature specs.

Walking skeleton:

- The walking skeleton is one small OpenSpec change.
- The walking skeleton's task list has many small groups.

Changes without an OpenSpec change:

- The developer decides whether a change is large enough to need an OpenSpec change.
- A change without an OpenSpec change gets its own issue only when it needs to be tracked, such as a bug.

Example: issue #25, "Routines," gives the path of the routines domain model file. The proposal of the OpenSpec change for routines lists issue #25 as its source. The proposal turns the routines domain model file into requirements with scenarios. The change's task list has 4 groups: the routines table, the routine endpoints, the routine steps in the Task run actor, and the routine screens. The pull request "Routines: 2. Routine endpoints" completes group 2. After group 4 merges, the change is archived, and the routines feature spec describes routines.

## Alternatives Considered

Sub-issues for each pull request, rejected:

- Each work item would be listed both in the change's task list and in a sub-issue.

OpenSpec specs without changes, rejected:

- Behavior would not be reviewed before code.
- Specs would be updated by hand in each pull request and would drift.

## Rationale

- Each work item is listed once, in the change's task list.
- Behavior is reviewed before code, when a wrong assumption costs least.
- The feature specs are updated when a change is archived.
- The walking skeleton's setup runs to thousands of lines. Many small groups keep each of its pull requests small.

## Consequences

- The feature specs show a feature's new behavior only after its whole change is archived.
- "One group per apply run" is a project convention. OpenSpec's apply skill works through every task unless told otherwise.

## Assumptions

None.

## Sources

### [About milestones](https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/about-milestones)

Retrieved 2026-11-27.

- A milestone groups issues.

  > You can use milestones to track progress on groups of issues or pull requests in a repository.

### [Adding sub-issues](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/adding-sub-issues)

Retrieved 2026-11-27.

- GitHub issues can have sub-issues under a parent issue.

  > You can add sub-issues to an issue to break down larger pieces of work into tasks. Your sub-issues show their relationship to the parent issue allowing you to track your work across GitHub.

### [Customizing the board layout](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/customizing-the-board-layout)

Retrieved 2026-11-27.

- Items on a GitHub Project board can be ordered by hand when the board is not sorted.

  > When a board is sorted, you cannot manually reorder items within a column. You can continue to move items from column to column.

### [OpenSpec](https://github.com/Fission-AI/OpenSpec)

Retrieved 2026-11-27.

- An OpenSpec change has a proposal, spec changes, a design, and a task list.

  > each change gets its own folder with proposal, specs, design, and tasks …

- The change is reviewed before any code is written.

  > Your AI writes these; you review the plan before any code is written.

### [Commands](https://github.com/Fission-AI/OpenSpec/blob/main/docs/commands.md)

Retrieved 2026-11-27.

- OpenSpec's apply skill works through every task unless told otherwise.

  > Reads `tasks.md` and identifies incomplete tasks
  >
  > Works through tasks one by one

- Archiving adds the change's spec changes to the feature specs.

  > Offers to sync delta specs if not already synced
  >
  > Merges changes into main `openspec/specs/` directory
