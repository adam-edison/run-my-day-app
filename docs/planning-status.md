# Planning Status

Repository: `/Users/aedison/repositories/run-my-day-app`, branch `main`. This is planning only: no code yet.

## 1. Open decisions, in order

Hosting and operations:


CI/CD and release:


Security:


Remaining technology records:


- [ ] After every decision record is final, rewrite all records to one standard format, with the same sections in the same order and a predictable flow.

## 2. Domain model wrap-up (step 2 of planning)

- [x] **Create `docs/glossary.md`:** every term, with a definition and an example. Definitions use only glossary terms.
- **Shrinking `docs/domain-model.md` to the overview** happens as each OpenSpec change is archived: the passages its specs cover are deleted and replaced with links to the specs. Behavior rules become requirements with scenarios, and most existing examples become scenarios. No work is needed before the first OpenSpec change.
- [ ] **Open proofread questions:**
  - [ ] A repeating block list that contains a routine plays the routine on every pass. Confirm this. The recommendation is yes, as written.
  - [ ] Fixed numbers that might need to be settings: appointment warnings (10 and 5 minutes), an appointment pause lasting until you resume, the 7-day window for unscheduled tasks, and the 5 and 3 loop counts for learned estimates.
- [ ] **Open question:** two blocks with overlapping events. Options: the later block takes over, the running block finishes first, or overlaps are refused.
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
- [ ] **Architecture:** finish principles, constraints, security, and performance.
- [ ] **Sensitive personal information:** decide whether end-to-end encryption is possible with server sync, calendar reads, and AI access through the MCP server. Until data can be stored securely, Run My Day does not encourage storing sensitive personal information, such as a license plate number, and no example in the docs shows it.
- [ ] **Technology decisions:** the decision records above, plus the Expo web trial and service worker.
- [ ] **Feature roadmap:** an ordered list of GitHub issues.
- [ ] **First OpenSpec change.**
- [ ] **Quick spikes before the walking skeleton.** Each Proposed decision record becomes Accepted only after its spike passes. All spikes run before any walking skeleton work. The spikes run in parallel, each in its own worktree, and are merged in. Spike code gets no code review: only the results are tested by hand. Spike code that is not needed is deleted after the spikes.
  - [ ] DR-0004 Expo: one screen plus a service worker in the Expo web build works offline.
  - [ ] DR-0016 expo-sqlite: in the web build, a task saved in expo-sqlite is still listed after a reload with the network off, and Drizzle queries on expo-sqlite run.
  - [ ] DR-0019 alerts: on phones, tapping the alert opens the app into the block. In the Expo web build, audio keeps playing in a hidden tab.
  - [ ] DR-0022 audio: in the Expo web build, scheduled sounds play within 100 milliseconds of their start mark in a hidden tab, and kokoro-js generates a 200-character announcement before it is due.
  - [ ] DR-0025 Tailscale: SSE works through Tailscale Serve.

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
