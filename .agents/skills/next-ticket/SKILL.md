---
name: next-ticket
description: Take the next ticket of this repository from choosing it to its merge, by calling one skill for each piece of the work. Use when the developer asks for the next ticket, names a ticket to build, or asks what to build next.
---

# Next ticket

Build one ticket at a time. Load each skill below when its piece starts, and finish it before loading the next one. Never work on a piece from memory.

| Order | Skill               | Ends when                                                    |
| ----- | ------------------- | ------------------------------------------------------------ |
| 1     | `pick-ticket`       | One ticket is In Progress and its branch is on GitHub        |
| 2     | `plan-ticket`       | The working comment has a "Confirmed plan" section           |
| 3     | `build-ticket`      | The working comment has a "Build finished" section           |
| 4     | `verify-ticket`     | The working comment has a "Verify finished" section          |
| 5     | `open-pull-request` | The pull request is open                                     |
| 6     | `hand-test`         | The developer merges the pull request, after any test rounds |

Follow the `github` skill for every request to GitHub. Follow the `decide` skill for every open point of the ticket, in every piece. Never stop to ask the developer a question. When `pick-ticket` finds a full queue of pull requests, only `hand-test` runs, and no new ticket starts.

## Keep working files in the repository folder

Every working file, such as the flow audit, its screenshots, or a draft of a pull request, goes in the ticket's own folder, `working-files/<number>/`, at the root of the branch's worktree. Create the folder with `mkdir -p working-files/<number>` when it is missing. Git ignores `working-files/`. Never use the system's temporary folder, because a restart empties it.

## Keep one working comment on the ticket

Each ticket has one working comment, which starts with the line `# Working comment`. It holds everything about the ticket that must survive a restart. Edit it in place, and never add a second comment to the ticket.

Its sections, in this order, are "Answers", "Assumptions", "Plan", the hand test steps, the automated steps, "Build finished", "Verify finished", and "Findings". Add each section when its piece of the work reaches it. The "Plan" heading becomes "Confirmed plan" when the developer confirms the plan.

Read the whole comment, or one section of it:

```bash
node_modules/.bin/tsx tools/github/run-github.script.ts working-comment show <number> --section "Answers"
```

Write the text of a section to a file in `working-files/<number>/`, and save it. The command creates the comment when the ticket has none, puts a new section in its place, and leaves the other sections as they are:

```bash
node_modules/.bin/tsx tools/github/run-github.script.ts working-comment set <number> --section "Plan" --body-file working-files/<number>/plan.md
```

Use `working-comment add` with the same options to add text to the end of a section. Saving the section "Confirmed plan" replaces the "Plan" section. For the hand test and the automated steps, use the section names "Hand test" and "Automated steps", and start the text with its full heading. Headings inside a section start with `###`, because `##` starts a new section.

The repository is public, so leave out secrets and local network addresses.

## Reply to the developer on GitHub

The harness wakes a stream when the developer posts on its ticket, its pull request, or a commit of its branch. The message holds the text of each post, so never read the post again from GitHub. Reply with this script, which finds the right place for the reply and adds the hidden line:

```bash
node_modules/.bin/tsx tools/harness/run-harness-reply.script.ts <link> <<'REPLY'
<text>
REPLY
```

The commands of the `github` skill add the hidden line too. End everything that you post in another way with the line `<!-- run-my-day-harness -->`. GitHub shows the same account for the developer and the streams, so this hidden line is how the harness tells a stream's own post from the developer's.

## Resume a started ticket

After `pick-ticket`, look for the ticket's working comment. When the ticket has only older, separate comments, create the working comment first. Copy in the newest answers, plan, steps, "Build finished", and "Verify finished" from the older comments, each under its section heading.

Then look for the ticket's pull request, and start at the first line that fits:

1. An open pull request: `hand-test`.
2. A "Verify finished" section: `open-pull-request`.
3. A "Build finished" section: `verify-ticket`.
4. A plan that the developer confirmed: `build-ticket`, on the ticket's branch.
5. Anything else: `plan-ticket`, with the answers and the assumptions already in the working comment.

A plan counts as confirmed only when a comment records the developer's own confirmation, under any heading. When that is unclear, show the developer the saved plan again, as step 8 of the `plan-ticket` skill describes.

## Fit the work to the ticket

Skip each instruction that does not apply to the ticket, such as screenshots for a ticket with no screen. Say what you skip in one sentence. For a ticket that changes nothing in the app, the hand test is a short list of what to read or try, and the automated steps are the checks that the plan names.

The developer reviews and merges the pull request. Never merge a pull request.

## Finish the ticket

This section is only for the session of a stream. In any other chat, the ticket ends with the merge.

A merge does not end the session of a stream. The harness tells the session once that its pull request merged or its ticket closed. The harness also cleans up the ticket's folder and branches by itself, so clean up nothing.

1. Do each task that remains after the merge, other than cleanup, such as filing a proposed ticket that the developer has seen and not refused. Most tickets have none.
2. Follow the `harness-done` skill to mark the session done. The harness then ends the session, and gives the stream its next ticket.
