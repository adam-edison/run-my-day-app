# Planning Status

Repository: `/Users/aedison/repositories/run-my-day-app`, branch `main`. This is planning only: no code yet.

## 1. Open decisions

- **Walking skeleton (#1):** what the walking skeleton contains. The issue's description is not the user's.
- **Quick capture:** whether #72 "Capture a task from anywhere" merges into #19 "Inbox, quick capture, and review".

## 2. Remaining planning steps

- [ ] **Clean up the planning status:** work through this file from top to bottom, so every fact is in its correct place and easy to find.
- [ ] **Payments:** DR-0049 decides a small monthly fee with a free trial for the hosted version, and donations through a sponsor button. The price and the payment processor are not decided.
- [ ] **Repository setup:** set up the repository on `main` with the technology stack, with no tickets yet. Copy from the kivaro repository at `~/repositories/kivaro`:
  - the ESLint config and its 25 custom rules, from `packages/static-checks/`, including the `no-comments` rule
  - the server patterns: one folder per feature with fixed file suffixes (controller, request, service, domain, repository), the `AsyncLocalStorage` request context with the signed-in user, domain error classes mapped to HTTP status codes, Zod parsing of every environment variable at start, standard and sync columns, and test types split by file suffix (unit, api, boundary)
- [ ] **Feature roadmap:** order the parent issues on the GitHub Project board, so the features needed first are built first.
- [ ] **First OpenSpec change.**

## 3. How the user wants to work

- Write in plain, technical, passive-voice English. Items never act on their own: not "a view picks" but "the view's filter matches." No shorthand ("waits," "decides," "lives on"). Use existing terms and never invent labels.
- Domain docs never specify voice commands or spoken phrases. Examples describe the action, such as "you set a reminder for 15:00", not what you say.
- Every rule gets an example drawn from the real use case. Show a concrete example of every change made.
- Prefer existing data structures over special cases. Keep every setting independent: no setting changes what another setting does.
- Ask one focused question per message, with options and an example in a narrow ASCII block. Check earlier decisions, in past conversations, kivaro, and the archived prototype, before asking anything.
- Confirm before writing files other than the files in `docs/domain-model/` and `docs/task-settings-guide.md`. Commit and push each finished change without asking.
