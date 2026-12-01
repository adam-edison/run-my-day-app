# Planning Status

Repository: `/Users/aedison/repositories/run-my-day-app`, branch `main`. This is planning only: no code yet.

## 1. Open decisions

None.

## 3. Remaining planning steps

- [x] **Domain model review:** every item in the domain model review is decided.
- [x] **Split the domain model:** `docs/domain-model/` has one file per feature, such as `docs/domain-model/music-library.md`.
- [x] **Alpha 1 scope:** each feature is a parent GitHub issue, and each feature for Alpha 1 has the Alpha 1 milestone. The milestones ship in this order: Alpha 1 (the developer's daily use, web app only, self-hosted locally only), Alpha 2 (the developer and friends), Beta (limited signups, free marketing starts), and Release 1.
- [ ] **Remaining scope:** set a milestone on every issue that has none.
- [x] **Principle gaps:** DR-0060 to DR-0064 check single source of truth, zero-trust validation, database integrity, fast development and testing, and human review. The OpenAPI reference applies generated documentation.
- [x] **Sensitive personal information:** DR-0053 records no end-to-end encryption. Users who want full control of their data self-host.
- [x] **Backup dump encryption:** DR-0027 encrypts each dump with age to a public key.
- [x] **Guided scripts:** DR-0055 gives every operation a guided script and a document.
- [x] **Two-factor authentication:** DR-0056 adds optional TOTP with backup codes.
- [x] **Self-hosted deployment:** DR-0054 records the server image, updates, and migrations. DR-0022 delivers the phone speech model in asset packs. CI/CD is recorded in DR-0030.
- [x] **Hosted deployment:** DR-0059 runs the same Docker Compose setup on a DigitalOcean Droplet, with Caddy for HTTPS and dumps in Spaces.
- [x] **API access for AI tools:** DR-0057 publishes a documented REST API with API keys. DR-0058 adds a local MCP server over the REST API. Its spike passed in Claude Code.
- [x] **Remove the kivaro files:** the kivaro summaries are deleted.
- [x] **Remove the domain model review:** delete `docs/domain-model-review.md` once every item is decided.
- [ ] **Clean up the planning status:** work through this file from top to bottom, so every fact is in its correct place and easy to find.
- [ ] **Payments:** DR-0049 decides a small monthly fee with a free trial for the hosted version, and donations through a sponsor button. The price and the payment processor are not decided.
- [ ] **Repository setup:** set up the repository on `main` with the technology stack, with no tickets yet. Copy from the kivaro repository at `~/repositories/kivaro`:
  - the ESLint config and its 25 custom rules, from `packages/static-checks/`, including the `no-comments` rule
  - the server patterns: one folder per feature with fixed file suffixes (controller, request, service, domain, repository), the `AsyncLocalStorage` request context with the signed-in user, domain error classes mapped to HTTP status codes, Zod parsing of every environment variable at start, standard and sync columns, and test types split by file suffix (unit, api, boundary)
- [ ] **Feature roadmap:** order the parent issues on the GitHub Project board, so the features needed first are built first.
- [ ] **First OpenSpec change.**

## 4. How the user wants to work

- Write in plain, technical, passive-voice English. Items never act on their own: not "a view picks" but "the view's filter matches." No shorthand ("waits," "decides," "lives on"). Use existing terms and never invent labels.
- Domain docs never specify voice commands or spoken phrases. Examples describe the action, such as "you set a reminder for 15:00", not what you say.
- Every rule gets an example drawn from the real use case. Show a concrete example of every change made.
- Prefer existing data structures over special cases. Keep every setting independent: no setting changes what another setting does.
- Ask one focused question per message, with options and an example in a narrow ASCII block. Check earlier decisions, in past conversations, kivaro, and the archived prototype, before asking anything.
- Confirm before writing files other than the files in `docs/domain-model/` and `docs/task-settings-guide.md`. Commit and push each finished change without asking.
