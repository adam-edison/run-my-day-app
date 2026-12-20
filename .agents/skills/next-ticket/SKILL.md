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
3. Check the queue of finished work before starting new work. Run `gh pr list --state open --json number,createdAt`. When 4 or more pull requests are open, start no new ticket. Instead, bring the oldest open pull request up to date with step 14, and ask the developer to hand test or merge it. Each open pull request conflicts again at every merge, so a short queue saves that rework.

   Choose the ticket. When the developer names a ticket, take that ticket. Otherwise, finish started work first: take the first ticket in the "Run My Day build order" GitHub project whose status is In Progress. Take the first Todo ticket only when no ticket is In Progress. The project's order is the build order:

   ```bash
   gh project item-list 4 --owner adam-edison --limit 300 --format json --jq '([.items[] | select(.status == "In Progress")] + [.items[] | select(.status == "Todo")])[0] | {number: .content.number, title: .content.title, status: .status}'
   ```

   An In Progress ticket whose issue is closed is set to Done, and the next one is taken. An In Progress ticket resumes from its branch, and from the plan and answers in its comments.

4. Read the ticket with `gh issue view <number>`, and read each document that the ticket links to. Also list the open tickets that change the same screen or engine, such as an edge case of this feature.
   - Before any plan or design, read every `docs/domain-model` file the feature touches. Read the developer's answers in the ticket comments too. For each existing rule the feature meets, such as repeats, completion, loops, groups, the one-run rule, undo, archive, and offline, say what the combination does. Name each combination the rules do not settle as a question.
   - Do the same before every later question, answer, or behavior change on the ticket, such as after a failed hand test. Read the whole section of each `docs/domain-model` file it touches, the ticket's recorded answers, and the matching files in `docs/design/screens`. Quote the rule that settles it and follow that rule. Ask the developer only what those files leave open, and say which files you read.
   - Find the design file in `docs/design/screens` for every screen the ticket adds or changes, and follow it exactly. When a screen has no design file, the plan names it as a question.
   - Build the whole feature as one branch and one pull request, whatever its size. Never split a ticket by size or stack pull requests. Refactoring for its own sake waits for #450.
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
   - Ask the developer every question from step 4 first, one decision at a time, and wait for every answer. Then write the steps files with those answers. A plan written before its questions are settled comes back to be redone.
   - Show the developer the plan: the steps files, each screen with its design file, each domain rule it follows, and each answer it uses. The plan has no open question.
   - Wait for the developer's own confirmation of the plan before building. Only the developer confirms a plan. A coordinator that starts a builder brings the plan to the developer and never confirms it on the developer's behalf.
   - Save the confirmed plan, the developer's answers, and both steps files as one comment on the ticket with `gh issue comment <number> --body-file <file>`. The repository is public, so leave out secrets and local network addresses.
   - Put each corrected domain rule into `docs/domain-model` first. Screen details stay in the steps file.
6. Switch to `main`, pull the latest commits, and create the branch `<number>-<short-kebab-title>`, such as `7-show-the-task-list`.
   - When the ticket needs work from an unmerged ticket, wait for that pull request to merge, or build the missing work on this branch and close both tickets with this pull request.
7. Build everything that the confirmed plan lists, and nothing it does not list. When a gap appears during the build, stop and report it to the developer. Write each worked example from `docs/domain-model` that the ticket touches as a unit test.
   - A branch holds only its feature. When a question or finding needs work outside the feature, file it as its own ticket by following the file-issue skill. When the feature depends on a missing piece, build that piece on this branch.
8. Run the static checks and the tests that the change touches until each one passes. The pull request workflow runs the full `npm run check` later.
   - Run `npm run format:check`, `npm run lint:check`, `npm run typecheck`, `npm run unused:check`, and `npm run duplicates:check`.
   - Run each test file that the change adds or changes, by passing its path to its package script, such as `npm run test:component -- tests/task/components/TasksScreen.component.test.tsx` or `npm run test:e2e -- e2e/tasks.e2e.test.ts`.
9. Turn the automated steps into a permanent end-to-end test.
   - Write the steps of `/tmp/automated-steps-<number>.md` as one Playwright test in `e2e/<behavior>.e2e.test.ts`, named for the behavior, such as `e2e/repeat-ends.e2e.test.ts`. Use the `test` from `e2e/_fixtures/test-with-server.ts` and a viewport of 393 by 659 pixels, plus the easiest and hardest display cases from the hand-test-steps skill. Check each step's expected result.
   - Run it with `npm run test:e2e -- e2e/<behavior>.e2e.test.ts`. The fixture starts its own database and server, so port 3100 and its data stay untouched.
   - Fix each step that fails, and repeat steps 8 and 9.
   - Commit the test with the branch. The Browser tests workflow runs it on main.
   - Audit every flow of each screen the change touches, in a real browser through Playwright, and write the audit to `/tmp/flow-audit-<number>.md`. List each control by mouse, by touch, and by keyboard alone. List each change from elsewhere: the item deleted, renamed, or given another status, an edit from another device, a reload mid-edit, a server error, an expired session, back and forward navigation, an empty list, a long list, duplicate names, and long text. Skip cases of the app open in more than one tab of the same browser, because the app allows one active tab. An edit from another device still counts. Give each case its expected result, try it, and take screenshots at 393 by 659 for an iPhone 16 in Safari. Until Alpha 2, skip desktop sizes, as DR-0105 states. Look at each screenshot. Add an end-to-end test for each case that changes data. Fix each case that fails, and ask the developer about each behavior that `docs/domain-model` does not settle.
10. Follow the review skill.
11. Commit with Conventional Commit titles. Each commit body explains why the change was made.
12. Push the branch with `git push -u origin <branch>`.
13. Open the pull request as a draft with `gh pr create --draft --head <branch> --title "<ticket title>" --body-file <file>`. The Check workflow skips draft pull requests, so a branch still being fixed spends no Actions minutes. The body states the point first, lists what the branch adds, and ends with `Closes #<number>` for each ticket it finishes.
14. Prepare the hand test. First, in the branch's worktree, run `git fetch` and `git merge origin/main`. Resolve each conflict, run `npm install`, rerun the checks and every test file from step 8, the end-to-end files included, and push. Main moves while a branch waits, so this run catches a test that the newest main breaks before the developer meets it. Then give the developer the hand test steps in chat.
   - Ask the developer to test only after this step has run for that branch, every time, including a retest after a fix. When a ticket has no screen of its own, build it together with the ticket that adds the screen.
15. Publish screenshots of every screen the hand test checks, by following the pr-screenshots skill. When the branch has no screen, say so in the pull request description instead.
16. Report to the developer: the pull request link, what the branch adds, which checks and test files passed, that the end-to-end test of the automated steps passed, and each finding from the review with its fix.

The developer reviews and merges the pull request. Never merge a pull request.

Before asking the developer to merge a pull request, run `gh pr view <number> --json mergeable` for it. When it reports `CONFLICTING`, merge main into the branch as step 14 does, and push. When it reports `UNKNOWN`, run the command again.

