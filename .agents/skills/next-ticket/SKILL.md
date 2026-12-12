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

4. Read the ticket with `gh issue view <number>`, and read each document that the ticket links to.
5. Switch to `main`, pull the latest commits, and create the branch `<number>-<short-kebab-title>`, such as `7-show-the-task-list`.
6. Build everything that the ticket's scope lists. Write each worked example from `docs/domain-model` that the ticket touches as a unit test.
7. Run the static checks and the tests that the change touches until each one passes. The pull request workflow runs the full `npm run check` later.
   - Run `npm run format:check`, `npm run lint:check`, `npm run typecheck`, `npm run unused:check`, and `npm run duplicates:check`.
   - Run each test file that the change adds or changes, by passing its path to its package script, such as `npm run test:component -- tests/task/components/TasksScreen.component.test.tsx` or `npm run test:e2e -- e2e/tasks.e2e.test.ts`.
8. Follow the review skill.
9. Commit with Conventional Commit titles. Each commit body explains why the change was made.
10. Push the branch with `git push -u origin <branch>`.
11. Open the pull request with `gh pr create --head <branch> --title "<ticket title>" --body-file <file>`. The body states the point first, lists what the branch adds, and ends with `Closes #<number>`.
12. Report to the developer: the pull request link, what the branch adds, which checks and test files passed, and each finding from the review with its fix.

The developer reviews and merges the pull request. Never merge a pull request.
