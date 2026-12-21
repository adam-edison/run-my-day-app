---
name: next-ticket
description: Take the next ticket of this repository from choosing it to its merge, by calling one skill for each piece of the work. Use when the developer asks for the next ticket, names a ticket to build, or asks what to build next.
---

# Next ticket

Build one ticket at a time. Load each skill below when its piece starts, and finish it before loading the next one. Never work on a piece from memory.

| Order | Skill               | Ends when                                                    |
| ----- | ------------------- | ------------------------------------------------------------ |
| 1     | `pick-ticket`       | One ticket is chosen and In Progress                         |
| 2     | `plan-ticket`       | The ticket has a "Confirmed plan" comment                    |
| 3     | `build-ticket`      | The ticket has a "Build finished" comment                    |
| 4     | `verify-ticket`     | The ticket has a "Verify finished" comment                   |
| 5     | `open-pull-request` | The pull request is open                                     |
| 6     | `hand-test`         | The developer merges the pull request, after any test rounds |

Follow the `ask` skill whenever a question about the ticket comes up, in every piece. When `pick-ticket` finds a full queue of pull requests, only `hand-test` runs, and no new ticket starts.

## Resume a started ticket

After `pick-ticket`, read the ticket's comments and look for its pull request. Start at the first line that fits:

1. An open pull request: `hand-test`.
2. A "Verify finished" comment: `open-pull-request`.
3. A "Build finished" comment: `verify-ticket`.
4. A plan that the developer confirmed: `build-ticket`, on the ticket's branch when it has one.
5. Anything else: `plan-ticket`, with the answers already in the comments.

A plan counts as confirmed only when a comment records the developer's own confirmation, under any heading, and no later question is unanswered. When that is unclear, show the developer the saved plan and ask whether to build it.

## Fit the work to the ticket

Skip each instruction that does not apply to the ticket, such as screenshots for a ticket with no screen. Say what you skip in one sentence. For a ticket that changes nothing in the app, the hand test is a short list of what to read or try, and the automated steps are the checks that the plan names.

The developer reviews and merges the pull request. Never merge a pull request.
