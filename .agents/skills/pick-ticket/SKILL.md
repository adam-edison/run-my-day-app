---
name: pick-ticket
description: Clean up finished branches, check the pull request queue, and choose the ticket to work on. Use as the first piece of the next-ticket skill.
---

# Pick a ticket

1. Check that `git status --short` lists nothing. When the command lists a file, tell the developer which files it lists, and stop.
2. Remove every finished branch. First run `git switch main` and `git pull --prune`.
   - For each local branch other than `main`, skip it when `gh pr list --state open --head <branch>` lists a pull request. Also skip it when the ticket number at the start of its name belongs to an open ticket, because that work resumes later.
   - Otherwise, check that its worktree, if it has one, has no uncommitted changes with `git -C <worktree> status --porcelain`. Also check that `git branch -r --contains <branch>` lists at least one branch. When a check fails, tell the developer which branch holds work that is not on GitHub, and stop.
   - Remove its worktree, if it has one, with `git worktree unlock <worktree>` and `git worktree remove <worktree>`. Then delete the branch with `git branch -d <branch>`.
   - When git refuses to delete a branch because it is not merged, show the developer the command `git branch -D <branch>` to run with `!`.
   - For each GitHub branch other than `main` without an open pull request, read the ticket number at the start of its name, after `reference/` when the name has it. When that ticket is closed, delete the branch with `git push origin --delete <branch>`.
3. Check the queue of finished work before starting new work. Run `gh pr list --state open --json number,createdAt`. When 4 or more pull requests are open, start no new ticket. Instead, follow the `hand-test` skill for the oldest open pull request, and ask the developer to hand test or merge it. Each open pull request conflicts again at every merge, so a short queue saves that rework.
4. Choose the ticket. When the developer names a ticket, take that ticket. Otherwise, finish started work first: take the first ticket in the "Run My Day build order" GitHub project whose status is In Progress. Take the first Todo ticket only when no ticket is In Progress. The project's order is the build order:

   ```bash
   gh project item-list 4 --owner adam-edison --limit 2000 --format json --jq '([.items[] | select(.status == "In Progress")] + [.items[] | select(.status == "Todo")])[0] | {number: .content.number, title: .content.title, status: .status}'
   ```

   An In Progress ticket whose issue is closed is set to Done, and the next one is taken.

5. Set the ticket's status to In Progress in the build order project. Find its item id, then set the status:

   ```bash
   gh project item-list 4 --owner adam-edison --limit 2000 --format json --jq '.items[] | select(.content.number == <number>) | .id'
   ```

   ```bash
   gh project item-edit --project-id PVT_kwHOAO7hjM4BvTw9 --id <item id> --field-id PVTSSF_lAHOAO7hjM4BvTw9zhtUd30 --single-select-option-id 47fc9ee4
   ```

6. Give the ticket its branch right away, so that approved work has a place to be pushed. Look for an existing branch:

   ```bash
   git branch --all --list '<number>-*' 'origin/<number>-*'
   ```

   - When the ticket has a branch, switch to it with `git switch <branch>`. Leave out `remotes/origin/` from the name, so that git creates the local branch.
   - Otherwise, create `<number>-<short-kebab-title>` from `main`, such as `7-show-the-task-list`, with `git switch -c <branch>`. Push it with `git push -u origin <branch>`.
