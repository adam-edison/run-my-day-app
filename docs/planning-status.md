# Planning Status

Repository: `/Users/aedison/repositories/run-my-day-app`, branch `main`. This is planning only: no code yet.

## 1. Open decisions

None.

## 2. Domain model wrap-up (step 2 of planning)

- [ ] **`docs/domain-model-review.md`** has about 60 remaining items. Most are edge cases, and they should be decided inside each feature's OpenSpec change rather than all up front. The new features in it aren't needed for an MVP:
  - conditions on steps and custom metric units
  - guidance channels (music cues, vibration, notifications)
  - timers, background music and playlists, and summaries
  - QR scan tasks, Sleep events, and the return reminder after an appointment
  - on-demand runs
  - more repeat options, projects in any order, and project dependencies
  - editing past runs, spacing between steps, and draft or paused progressions

## 3. Remaining planning steps

- [x] **Domain model review:** decide every item in `docs/domain-model-review.md` before MVP scope.
- [x] **Split the domain model:** `docs/domain-model/` has one file per feature, such as `docs/domain-model/music-library.md`.
- [ ] **MVP scope:** pick the features for the first version. CSV import and export of tasks are in the MVP, as recorded in DR-0051. The MVP is the web app only, self-hosted locally only. Features are cut one at a time from the full domain model.
  - Cut from the MVP: achievements.
- [x] **Principle gaps:** DR-0060 to DR-0064 check single source of truth, zero-trust validation, database integrity, fast development and testing, and human review. The OpenAPI reference applies generated documentation.
- [x] **Sensitive personal information:** DR-0053 records no end-to-end encryption. Users who want full control of their data self-host.
- [x] **Backup dump encryption:** DR-0027 encrypts each dump with age to a public key.
- [x] **Guided scripts:** DR-0055 gives every operation a guided script and a document.
- [x] **Two-factor authentication:** DR-0056 adds optional TOTP with backup codes.
- [x] **Self-hosted deployment:** DR-0054 records the server image, updates, and migrations. DR-0022 delivers the phone speech model in asset packs. CI/CD is recorded in DR-0030.
- [x] **Hosted deployment:** DR-0059 runs the same Docker Compose setup on a DigitalOcean Droplet, with Caddy for HTTPS and dumps in Spaces.
- [x] **API access for AI tools:** DR-0057 publishes a documented REST API with API keys. DR-0058 adds a local MCP server over the REST API. Its spike passed in Claude Code.
- [ ] **Remove the kivaro files:** check that `docs/kivaro-architecture.md` and `docs/kivaro-rules.md` hold nothing still needed, then delete them.
- [x] **Remove the domain model review:** delete `docs/domain-model-review.md` once every item is decided.
- [ ] **Clean up the planning status:** work through this file from top to bottom, so every fact is in its correct place and easy to find.
- [ ] **Payments:** DR-0049 decides a small monthly fee with a free trial for the hosted version, and donations through a sponsor button. The price and the payment processor are not decided.
- [ ] **Repository setup:** set up the repository on `main` with the technology stack, with no tickets yet.
- [ ] **Feature roadmap:** open tickets as GitHub issues, grouped in milestones and ordered so the features needed first are built first.
- [ ] **First OpenSpec change.**

## 4. How the user wants to work

- Write in plain, technical, passive-voice English. Items never act on their own: not "a view picks" but "the view's filter matches." No shorthand ("waits," "decides," "lives on"). Use existing terms and never invent labels.
- Domain docs never specify voice commands or spoken phrases. Examples describe the action, such as "you set a reminder for 15:00", not what you say.
- Every rule gets an example drawn from the real use case. Show a concrete example of every change made.
- Prefer existing data structures over special cases. Keep every setting independent: no setting changes what another setting does.
- Ask one focused question per message, with options and an example in a narrow ASCII block. Check earlier decisions, in past conversations, kivaro, and the archived prototype, before asking anything.
- Confirm before writing files other than the files in `docs/domain-model/` and `docs/task-settings-guide.md`. Commit and push each finished change without asking.

## 5. After the MVP

- [ ] **Sharing and browsing setups:** work out this feature in detail.
  - People share their routines, progressions, and habits for other people to use.
  - A browser lists shared routines, progressions, and habits.
  - People copy a shared routine, progression, or habit into their own setup.
