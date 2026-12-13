---
name: next-ticket
description: Build the next ticket of this repository, from choosing the ticket to pushing its branch. Use when the developer asks for the next ticket, names a ticket to build, or asks what to build next.
---

# Next ticket

Build one ticket at a time.

1. Check that `git status --short` lists nothing. When the command lists a file, tell the developer which files it lists, and stop.
2. Remove every finished branch. First run `git switch main` and `git pull --prune`.
   - For each local branch other than `main`, skip it when `gh pr list --state open --head <branch>` lists a pull request.
   - Otherwise, check that its worktree, if it has one, has no uncommitted changes with `git -C <worktree> status --porcelain`. Also check that `git branch -r --contains <branch>` lists at least one branch. When a check fails, tell the developer which branch holds work that is not on GitHub, and stop.
   - Remove its worktree, if it has one, with `git worktree unlock <worktree>` and `git worktree remove <worktree>`. Then delete the branch with `git branch -d <branch>`.
   - When git refuses to delete a branch because it is not merged, show the developer the command `git branch -D <branch>` to run with `!`.
   - For each GitHub branch other than `main` without an open pull request, read the ticket number at the start of its name, after `reference/` when the name has it. When that ticket is closed, delete the branch with `git push origin --delete <branch>`.
3. Choose the ticket. When the developer names a ticket, take that ticket. Otherwise, take the first ticket in the "Run My Day build order" GitHub project that is not done. The project's order is the build order:

   ```bash
   gh project item-list 4 --owner adam-edison --limit 200 --format json --jq '[.items[] | select(.status != "Done")][0] | {number: .content.number, title: .content.title}'
   ```

4. Read the ticket with `gh issue view <number>`, and read each document that the ticket links to. Also list the open tickets that change the same screen or engine, such as an edge case of this feature.
5. Write the hand test before the code, in `/tmp/test-steps-<number>.md`. Skip this step when the file already exists from step 16.
   - First, set the ticket's status to In Progress in the build order project. Find its item id, then set the status:

     ```bash
     gh project item-list 4 --owner adam-edison --limit 200 --format json --jq '.items[] | select(.content.number == <number>) | .id'
     ```

     ```bash
     gh project item-edit --project-id PVT_kwHOAO7hjM4BvTw9 --id <item id> --field-id PVTSSF_lAHOAO7hjM4BvTw9zhtUd30 --single-select-option-id 47fc9ee4
     ```

   - Write numbered steps that start at "Open the app". Give each step its expected result.
   - Cover the ticket's scope. Also cover the nearby cases that apply: undo, a Done task, a deleted item, a phone-width screen, and an error from the server.
   - Mark each behavior that `docs/domain-model` does not state with `[assumption]`.
   - Propose the small tickets from step 4 that could join this ticket as one testable unit.
   - Open the file with `subl /tmp/test-steps-<number>.md`. Ask the developer to correct it, and wait for the answer before building.
   - Put each corrected domain rule into `docs/domain-model` first. Screen details stay in the steps file.
6. Switch to `main`, pull the latest commits, and create the branch `<number>-<short-kebab-title>`, such as `7-show-the-task-list`.
7. Build everything that the ticket's scope and the corrected steps list. Write each worked example from `docs/domain-model` that the ticket touches as a unit test.
8. Run the static checks and the tests that the change touches until each one passes. The pull request workflow runs the full `npm run check` later.
   - Run `npm run format:check`, `npm run lint:check`, `npm run typecheck`, `npm run unused:check`, and `npm run duplicates:check`.
   - Run each test file that the change adds or changes, by passing its path to its package script, such as `npm run test:component -- tests/task/components/TasksScreen.component.test.tsx` or `npm run test:e2e -- e2e/tasks.e2e.test.ts`.
9. Walk the hand test yourself before handing it over.
   - Write the steps of `/tmp/test-steps-<number>.md` as one Playwright test in `e2e/walk-<number>.e2e.test.ts`. Use the `test` from `e2e/_fixtures/test-with-server.ts` and a viewport of 390 by 844 pixels. Check each step's expected result.
   - Run it with `npm run test:e2e -- e2e/walk-<number>.e2e.test.ts`. The fixture starts its own database and server, so port 3100 and its data stay untouched.
   - Fix each step that fails, and repeat steps 8 and 9.
   - Delete the walk file before committing.
10. Follow the review skill.
11. Commit with Conventional Commit titles. Each commit body explains why the change was made.
12. Push the branch with `git push -u origin <branch>`.
13. Open the pull request with `gh pr create --head <branch> --title "<ticket title>" --body-file <file>`. The body states the point first, lists what the branch adds, and ends with `Closes #<number>` for each ticket it finishes.
14. Prepare port 3100 for the developer. In the main checkout, run `git switch --detach <branch>` and `npm run build:web`. When the change needs a server restart or a migration, give the developer the exact `!` commands, and check that port 3100 answers afterward.
15. Report to the developer: the pull request link, what the branch adds, which checks and test files passed, that the hand test walk passed, and each finding from the review with its fix. Open the steps file again with `subl`.
16. While the developer tests, prepare the next ticket. Take the first ticket after this one in the build order, and do steps 4 and 5 for it without changing branches or writing code. Give its steps file to the developer after they finish testing this ticket.

The developer reviews and merges the pull request. Never merge a pull request.

## Overnight run

When the developer asks for an overnight run, build several tickets in a row without waiting for merges.

- Build only the tickets the developer lists, in build order. Each has a `/tmp/test-steps-<number>.md` that the developer has corrected, so skip the wait in step 5. Skip steps 14 and 16.
- Create the first branch from `main`, or from the open branch the developer names. Create each later branch from the branch before it.
- Open each pull request with `--base <branch before it>`, so it shows only its own ticket. Its body names the pull request it builds on.
- When a build meets a behavior that neither `docs/domain-model` nor the corrected steps settle, write the question in the run report and stop that ticket. Continue with the next ticket only when it does not build on the stopped one, from the last finished branch.
- At the end, write `/tmp/overnight-report.md`. It lists each pull request in merge order, each open question, and the commands that prepare port 3100 for the first pull request. Open it with `subl`, and send a push notification.
- The developer tests and merges in order. After each merge, rebase the next branch on `main`, change its pull request's base to `main` with `gh pr edit <number> --base main`, rerun its touched tests, and push with `git push --force-with-lease`.
