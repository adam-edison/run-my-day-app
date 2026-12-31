---
name: pick-ticket
description: Clean up finished branches, check the pull request queue, and choose the ticket to work on. Use as the first piece of the next-ticket skill.
---

# Pick a ticket

1. Clean up finished work. Run the script from the main folder of the clone:

   ```bash
   node_modules/.bin/tsx tools/harness/run-harness-clean-up.script.ts
   ```

   It updates `main`, and removes each branch whose ticket is closed and whose work is on GitHub, with its worktree. It also deletes the merged branches of closed tickets on GitHub. It prints what it removed, what it kept, and why. The harness runs the same clean-up after each finished ticket, so there is often nothing left.

   - When it names uncommitted files in the main folder, tell the developer which files it lists, and stop.
   - When it keeps a branch because of uncommitted files or commits that are not on GitHub, tell the developer which branch holds that work, and stop.
   - When git refuses to delete a branch, show the developer the printed command to run with `!`.

2. List what each stream holds:

   ```bash
   node_modules/.bin/tsx tools/harness/run-harness-status.script.ts
   ```

3. Check the queue of finished work before starting new work. List the open pull requests:

   ```bash
   node_modules/.bin/tsx tools/github/run-github.script.ts pulls list
   ```

   The status in step 2 lists one line for each stream that runs. When as many pull requests are open as streams run, or more, start no new ticket. Instead, follow the `hand-test` skill for the oldest open pull request, and ask the developer to hand test or merge it. Each open pull request conflicts again at every merge, so a short queue saves that rework.

4. Choose the ticket. When the developer or the harness names a ticket, take that ticket. The harness names it in the first message of a stream's session. Otherwise, finish started work first: when step 2 shows a stream that holds a ticket, take that ticket only when no session works on it. A stream's session has the ticket's number at the start of its name in `claude agents --json --all`. When no held ticket is left without a session, let the harness pick:

   ```bash
   node_modules/.bin/tsx tools/harness/run-harness-pick.script.ts
   ```

   The harness picks a ticket whenever a stream is free and any ticket can start. A ticket that waits for another open ticket cannot start. A ticket cannot start either while streams hold two unfinished tickets with one of its `area: ` labels. So in each area, one ticket is built, and the next one is planned. The harness chooses in this order:

   1. It takes tickets of the current milestone first. That is the first open milestone, by title, with an open ticket.
   2. Within the milestone, it takes In Progress tickets before Todo tickets.
   3. Among those, it takes the ticket that shares the fewest `area: ` labels with unfinished work. A ticket without an `area: ` label counts as sharing every one of them.
   4. When several tickets share equally few, it takes the first one in the "Run My Day build order" GitHub project.

   When no ticket of the current milestone can start, it takes one in the same way from the first later milestone that has one. Tickets without a milestone come last. It first moves the ticket into the current milestone on GitHub. When GitHub does not confirm the move, no stream takes the ticket.

   The harness saves the ticket it picks as held by a stream. When it prints "Nothing picked", or that GitHub did not confirm a move, tell the developer the reason it gives, and stop. Never choose a ticket in another way.

5. Begin the ticket:

   ```bash
   node_modules/.bin/tsx tools/harness/run-harness-begin.script.ts <number>
   ```

   The script sets the ticket to In Progress. It opens the ticket's branch in its own worktree, or creates the branch from the newest `main` and pushes it, so that approved work has a place to be pushed. It also installs the packages, and prints the branch and the folder. When it says that the folder does not have the newest commits, merge them first.

6. Open the printed folder with the `EnterWorktree` tool and its `path` option, and work there.
