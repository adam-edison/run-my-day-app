---
name: github
description: Read and change this repository's tickets, comments, build order, pull requests, checks, and workflow runs with one short command each. Use before every GitHub request, also for a ticket that no stream works on, instead of writing a gh command.
---

# GitHub

Run each command from the root of a worktree or a clone of this repository:

```bash
node_modules/.bin/tsx tools/github/run-github.script.ts <command>
```

Use this client first. Use `gh` only when the client has no command for the request, such as a request to another repository.

| Commands                                                                          | What they do                                                          |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `tickets list`, `search`, `show`, `edit`, `close`, `reopen`, `file`, `create`     | Find, read, and change tickets                                        |
| `comments list`, `add`, `edit`                                                    | Read and write comments on a ticket or a pull request                 |
| `working-comment show`, `set`, `add`                                              | Read and change one section of a ticket's working comment             |
| `sub-tickets list`, `add`, `remove` and `blockers list`, `add`, `remove`          | Read and change the links between tickets                             |
| `build-order next`, `add`, `set-status`, `move`                                   | Read the order of the tickets, and change their status and their place |
| `pulls list`, `show`, `open`, `edit`, `close`, `ready`, `can-merge`, `files`, `diff` | Read and change pull requests                                      |
| `reviews list` and `threads list`, `reply`, `resolve`, `unresolve`                | Read reviews, and answer line comments                                |
| `checks list`, `wait` and `runs list`, `log`, `again`, `start`                    | Read checks and the log of failed steps, and start workflows          |
| `milestones list`, `create` and `labels list`, `create`                           | Read and add milestones and labels                                    |
| `branches list`, `releases list`, `limits show`                                   | Read project information                                              |

- Run `help` to see the options of every command.
- `tickets list` shows every open ticket with its status, one milestone after another, by title. Within a milestone, In Progress tickets come first, then Todo tickets in the order of the build order project. The harness prefers tickets that share few areas with unfinished work, so it can take them in another order. The `pick-ticket` skill describes its rule. Narrow it with `--status`, `--milestone`, and `--label`.
- The repository is public, so the commands show only what the developer's account wrote. They leave out the text of every other account, the workflow runs of forks, and the names of the checks on a pull request of another account. The text output says how much is left out, and `--json` leaves it out without a count. Never read that text in another way, such as with `gh` or a browser, unless the developer asks for it.
- Add `--json` to get the same facts as JSON.
- Give a long text with `--body-file <file>`, or with `--body-file -` and a heredoc.
- The client adds the hidden line `<!-- run-my-day-harness -->` to every comment it writes, so leave it out of the text.
- `pulls open` starts the title with the ticket number of the branch, such as `#817: `. The title of a branch without a ticket number stays as given.
- When a message says that a change may still have worked, look on GitHub before you send the change again.

A command changes GitHub right away. The approval rules of the other skills still apply. For example, the developer asks for a ticket or approves its draft before `tickets file` runs. No command merges a pull request, because only the developer merges.
