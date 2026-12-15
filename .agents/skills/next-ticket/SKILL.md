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
   - Estimate the ticket's source lines: the lines that its branch will add or change, without tests, markdown, generated files such as migration snapshots, `package-lock.json`, and binary files.
   - When the estimate is over 600 lines, propose a split into tickets that each fit, and wait for the developer's approval. Create the approved tickets in the build order, and start with the first one.
5. Write the hand test and the automated steps before the code, in `/tmp/test-steps-<number>.md` and `/tmp/automated-steps-<number>.md`.
   - First, set the ticket's status to In Progress in the build order project. Find its item id, then set the status:

     ```bash
     gh project item-list 4 --owner adam-edison --limit 200 --format json --jq '.items[] | select(.content.number == <number>) | .id'
     ```

     ```bash
     gh project item-edit --project-id PVT_kwHOAO7hjM4BvTw9 --id <item id> --field-id PVTSSF_lAHOAO7hjM4BvTw9zhtUd30 --single-select-option-id 47fc9ee4
     ```

   - Write the steps by following the hand-test-steps skill.
   - Propose the small tickets from step 4 that could join this ticket as one testable unit.
   - Open the hand test file with `subl -b /tmp/test-steps-<number>.md`, which opens it without taking focus. Ask the developer to correct it, and wait for the answer before building.
   - Put each corrected domain rule into `docs/domain-model` first. Screen details stay in the steps file.
6. Switch to `main`, pull the latest commits, and create the branch `<number>-<short-kebab-title>`, such as `7-show-the-task-list`.
   - When the ticket needs an unmerged ticket, build it as a GitHub stack instead. Check out the top branch of that ticket's stack, and add this branch with `gh stack add <branch>`. Use `gh stack init <branch>` when the unmerged ticket has no stack yet.
   - To take new commits from main or a lower branch, run `gh stack rebase`, then `gh stack push`. Force pushes to stack branches are allowed; force pushes to main and develop stay blocked.
7. Build everything that the ticket's scope and the corrected steps list. Write each worked example from `docs/domain-model` that the ticket touches as a unit test.
   - A branch holds only its ticket's scope. When a question or finding needs work outside that scope, such as a missing piece that this ticket depends on, file it as its own ticket before this one in the build order, and build it on its own branch first.
8. Run the static checks and the tests that the change touches until each one passes. The pull request workflow runs the full `npm run check` later.
   - Run `npm run format:check`, `npm run lint:check`, `npm run typecheck`, `npm run unused:check`, and `npm run duplicates:check`.
   - Run each test file that the change adds or changes, by passing its path to its package script, such as `npm run test:component -- tests/task/components/TasksScreen.component.test.tsx` or `npm run test:e2e -- e2e/tasks.e2e.test.ts`.
9. Turn the automated steps into a permanent end-to-end test.
   - Write the steps of `/tmp/automated-steps-<number>.md` as one Playwright test in `e2e/<behavior>.e2e.test.ts`, named for the behavior, such as `e2e/repeat-ends.e2e.test.ts`. Use the `test` from `e2e/_fixtures/test-with-server.ts` and a viewport of 393 by 659 pixels, plus the easiest and hardest display cases from the hand-test-steps skill. Check each step's expected result.
   - Run it with `npm run test:e2e -- e2e/<behavior>.e2e.test.ts`. The fixture starts its own database and server, so port 3100 and its data stay untouched.
   - Fix each step that fails, and repeat steps 8 and 9.
   - Commit the test with the branch. The Browser tests workflow runs it on main.
   - Audit every flow of each screen the change touches, in a real browser through Playwright, and write the audit to `/tmp/flow-audit-<number>.md`. List each control by mouse, by touch, and by keyboard alone. List each change from elsewhere: the item deleted, renamed, or given another status, an edit in another tab, a reload mid-edit, a server error, an expired session, back and forward navigation, an empty list, a long list, duplicate names, and long text. Give each case its expected result, try it, and take screenshots at 1280 by 800 for a desktop and 393 by 659 for an iPhone 16 in Safari. Look at each screenshot. Add an end-to-end test for each case that changes data. Fix each case that fails, and ask the developer about each behavior that `docs/domain-model` does not settle.
10. Follow the review skill.
11. Commit with Conventional Commit titles. Each commit body explains why the change was made.
12. Push the branch with `git push -u origin <branch>`.
13. Open the pull request as a draft with `gh pr create --draft --head <branch> --title "<ticket title>" --body-file <file>`. The Check workflow skips draft pull requests, so a branch still being fixed spends no Actions minutes. The body states the point first, lists what the branch adds, and ends with `Closes #<number>` for each ticket it finishes.
   - In a stack, run `gh stack submit --auto --open` after opening the pull request, so GitHub links it into the stack.
14. Prepare port 3100 for the developer. First, in the branch's worktree, run `git fetch` and `git merge origin/main`, or, in a stack, run `gh stack rebase` and `gh stack push`. Resolve each conflict, run `npm install`, rerun the checks from step 8, and push. Then, in the main checkout, run `git switch --detach <branch>`, `npm install`, `npm run db:reset`, `npm run db:migrate`, and `npm run build:web`, then open the steps file with `subl -b`. Check that port 3100 answers. When it does not, or the change needs a server restart, give the developer the exact `!` command.
   - Run `gh pr ready <number>` for each pull request of the branch once its audit and screenshots pass, so the Check workflow runs before the developer merges.
   - Ask the developer to test only after this step has run for that branch, every time, including a retest after a fix. When a ticket has no screen of its own, build it together with the ticket that adds the screen.
15. Report to the developer: the pull request link, what the branch adds, which checks and test files passed, that the end-to-end test of the automated steps passed, and each finding from the review with its fix. Open the hand test file again with `subl -b`.

The developer reviews and merges the pull request. Never merge a pull request.

Before asking the developer to merge a pull request, run `gh pr view <number> --json mergeable` for it. When it reports `CONFLICTING`, merge main into the branch as step 14 does, and push. When it reports `UNKNOWN`, run the command again.

