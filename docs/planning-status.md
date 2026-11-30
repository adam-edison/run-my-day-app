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

- [ ] **MVP scope:** pick the features for the first version. CSV import and export of tasks are in the MVP, as recorded in DR-0051.
- [ ] **Principle gaps:** no record says how these principles in `docs/architecture/principles.md` are checked: single source of truth, zero-trust validation, database integrity, and fast development and testing. No record applies or checks generated documentation. No record makes a human approval required before a pull request is merged.
- [ ] **Sensitive personal information:** decide whether end-to-end encryption is possible with server sync, calendar reads, and AI access through the MCP server. Include the option that the server stores no readable user data, with all data on the devices and only encrypted data passing through the server. DR-0052 computes values older than 90 days on the server, and that option would change it. Until data can be stored securely, Run My Day does not encourage storing sensitive personal information, such as a license plate number, and no example in the docs shows it.
- [ ] **Feature roadmap:** an ordered list of GitHub issues.
- [ ] **First OpenSpec change.**

## 4. How the user wants to work

- Write in plain, technical, passive-voice English. Items never act on their own: not "a view picks" but "the view's filter matches." No shorthand ("waits," "decides," "lives on"). Use existing terms and never invent labels.
- Domain docs never specify voice commands or spoken phrases. Examples describe the action, such as "you set a reminder for 15:00", not what you say.
- Every rule gets an example drawn from the real use case. Show a concrete example of every change made.
- Prefer existing data structures over special cases. Keep every setting independent: no setting changes what another setting does.
- Ask one focused question per message, with options and an example in a narrow ASCII block. Check earlier decisions, in past conversations, kivaro, and the archived prototype, before asking anything.
- Confirm before writing files other than `docs/domain-model.md` and `docs/task-settings-guide.md`. Commit and push each finished change without asking.

## 5. After the MVP

- [ ] **Sharing and browsing setups:** work out this feature in detail.
  - People share their routines, progressions, and habits for other people to use.
  - A browser lists shared routines, progressions, and habits.
  - People copy a shared routine, progression, or habit into their own setup.
