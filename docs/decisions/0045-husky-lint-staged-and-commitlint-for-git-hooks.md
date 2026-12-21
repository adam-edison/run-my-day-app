# DR-0045: Husky, lint-staged, and commitlint for Git Hooks

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-21

## Context

Each branch is worked on in its own git worktree of one repository. Worktrees are created inside the repository folder. Up to 4 worktrees have work in progress at once. Each worktree that runs code has its dependencies installed.

Git hooks in worktrees:

- All worktrees share the repository git config. Husky sets the hooks path in that config once, and every worktree reads it.
- Husky sets a relative hooks path.
- Git resolves a relative hooks path from the root of the worktree where the hook runs. Each worktree uses its own Husky hooks folder.
- Husky generates its hooks folder when dependencies are installed.
- lefthook writes its hooks into the shared git directory. The hooks exist in every worktree at once.
- lint-staged backs up the original state in a git stash. All worktrees share the stash.

Tools:

- Husky is 2 kB with no dependencies. Its latest version is 9.1.7.
- lefthook passes the staged files to a command. It can add the fixed files back to the commit.
- lint-staged runs formatters and linters on staged files only. It supports one config per package in a monorepo. Its latest version is 17.6.2.
- commitlint checks commit messages against a convention when they are written. Its latest version is 21.2.4.

Example: a new worktree is created for a feature branch. Dependencies are installed in it. A commit with a badly formatted file runs Prettier on that file through lint-staged, and commitlint checks the message.

## Decision

- Husky 9 runs the git hooks.
- lint-staged 17 runs Prettier, the type-aware ESLint, and the related unit and component tests on staged files before each commit.
- The full type check runs before each commit that changes code files, and in CI. It takes about 4 seconds on the developer's Mac.
- The full ESLint run, every unit, component, and API test, and the new or changed boundary tests run on each pull request.
- commitlint 21 checks each commit message.
- Every worktree installs packages, including a worktree with only docs changes. The hooks run in every worktree.

Example: a developer changes one line in the routine service and commits. lint-staged runs Prettier and ESLint on that file, the full type check, and the unit tests that import it. commitlint then checks the commit message. On the pull request, the full ESLint run and every unit, component, and API test run. No boundary test runs, because the change edits none.

## Alternatives Considered

Every unit test before each commit, as kivaro does, rejected:

- Kivaro's pre-commit hook runs all 203 unit test files on every commit, whatever changed. The unit tests alone take 10.5 to 12.4 seconds.

lefthook, rejected:

- It replaces lint-staged's staged-file handling with its own config.

simple-git-hooks, rejected:

- It allows only one command per hook.

nano-staged in place of lint-staged, rejected:

- nano-staged runs commands on staged files, like lint-staged.
- It has no dependencies and is 52 kB. Its README claims it is more than 2 times lighter than lint-staged.
- Its README does not document one config per package in a monorepo.

Cocogitto in place of commitlint, rejected:

- Cocogitto checks commits against the Conventional Commits specification.
- It offers a GitHub Action and a bot that check pull requests. The bot is standalone and needs no config.
- It installs through Cargo and other system package managers. Its docs do not list npm.

## Rationale

- Husky is small.
- Husky works in a worktree after dependencies are installed in it.
- Each worktree that runs code has its dependencies installed.

## Consequences

- lint-staged and commitlint both work with Husky and lefthook.

## Assumptions

- A new worktree has no Husky hooks folder until dependencies are installed in it. Until then, no hook runs in that worktree. Not found in official sources as of 2026-11-28.
- Two worktrees that commit at the same moment can touch the same lint-staged stash list. Not found in official sources as of 2026-11-28.

## Sources

### [Command Line Interface (Vitest)](https://vitest.dev/guide/cli)

Retrieved 2026-12-01.

- `vitest related` runs only the tests that cover the given source files, and the docs show it in a lint-staged config with `--run`. Read from a search summary, not word for word.

### [git-config Documentation](https://git-scm.com/docs/git-config)

Retrieved 2026-11-27.

- A relative hooks path is resolved from where the hooks run.

  > A relative path is taken as relative to the directory where the hooks are run …

### [githooks Documentation](https://git-scm.com/docs/githooks)

Retrieved 2026-11-27.

- Hooks run in the root of the working tree.

  > Before Git invokes a hook, it changes its working directory to either $GIT_DIR in a bare repository or the root of the working tree in a non-bare repository.

### [git-worktree Documentation](https://git-scm.com/docs/git-worktree)

Retrieved 2026-11-27.

- The config file is shared by all worktrees.

  > By default, the repository `config` file is shared across all worktrees.

- Refs under `refs/` are shared.

  > In general, all pseudo refs are per-worktree and all refs starting with `refs/` are shared.

### [gitrepository-layout Documentation](https://git-scm.com/docs/gitrepository-layout)

Retrieved 2026-11-27.

- Worktrees use the hooks folder of the common git directory.

  > This directory is ignored if $GIT_COMMON_DIR is set and "$GIT_COMMON_DIR/hooks" will be used instead.

### [Husky](https://typicode.github.io/husky/)

Retrieved 2026-11-27.

- Husky is small and sets git's hooks path.

  > Just `2 kB` (📦 _gzipped_) with no dependencies.
  >
  > Uses new Git feature (`core.hooksPath`).

### [husky/index.js](https://raw.githubusercontent.com/typicode/husky/main/index.js)

Retrieved 2026-11-27.

- Husky sets a relative hooks path and generates its hooks folder during install. The page was read as a summary, so no verbatim quote is available.

### [Lefthook](https://lefthook.dev/)

Retrieved 2026-11-27.

- lefthook installs hooks into the git directory.

  > Lefthook installs the configured hooks into `.git/hooks/`.

### [run | Lefthook](https://lefthook.dev/configuration/run/)

Retrieved 2026-11-28.

- lefthook passes the staged files to a command.

  > staged files which you try to commit.

### [stage_fixed | Lefthook](https://lefthook.dev/configuration/stage_fixed/)

Retrieved 2026-11-28.

- lefthook can add the fixed files back to the commit.

  > When set to `true` lefthook will automatically call `git add` on files after running the command or script.

### [nano-staged | GitHub](https://github.com/usmanyunusov/nano-staged)

Retrieved 2026-11-28.

- nano-staged runs commands on staged files.

  > Tiny tool to run commands for modified, staged, and committed files in a GIT repository.

- It has no dependencies and is 52 kB.

  > No dependencies.
  >
  > Small: 52kB

- It claims to be more than 2 times lighter than lint-staged.

  > 2x+ lighter than lint-staged.

### [Cocogitto | GitHub](https://github.com/cocogitto/cocogitto)

Retrieved 2026-11-28.

- Cocogitto enforces Conventional Commits with a GitHub Action and a bot.

  > **GitHub integration:** enforce the conventional commits specification with our GitHub action and bot.

- The bot checks pull requests with no config.

  > is a standalone, zero-config bot checking your pull requests against the Conventional Commits specification.

### [Cocogitto docs](https://docs.cocogitto.io/)

Retrieved 2026-11-28.

- Cocogitto is a conventional commit toolbox. Its install options include Cargo, Homebrew, and Chocolatey, and do not include npm. The page was read as a summary, so no verbatim quote is available for the install list.

  > The conventional commit toolbox

### [simple-git-hooks | GitHub](https://github.com/toplenboren/simple-git-hooks)

Retrieved 2026-11-27.

- simple-git-hooks allows one command per hook.

  > this package allows you to set only one command per git hook.

### [lint-staged | GitHub](https://github.com/lint-staged/lint-staged)

Retrieved 2026-11-27.

- lint-staged backs up the original state in a git stash.

  > By default _lint-staged_ creates a `git stash` as a backup of the original state before running any configured tasks …

- lint-staged supports one config per package.

  > Install _lint-staged_ on the monorepo root level and add separate configuration files in each package.

### [commitlint](https://commitlint.js.org/)

Retrieved 2026-11-27.

- commitlint checks commit messages against a convention.

  > helps your team adhere to a commit convention …

### [npm registry: husky, lefthook, lint-staged, @commitlint/cli](https://www.npmjs.com/package/husky)

Retrieved 2026-11-27.

- Husky's latest version is 9.1.7.

  > version = '9.1.7'

- lint-staged's latest version is 17.6.2.

  > version = '17.6.2'

- commitlint's latest version is 21.2.4.

  > version = '21.2.4'
