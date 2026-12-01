# Planning Status

Repository: `/Users/aedison/repositories/run-my-day-app`, branch `main`. This is planning only: no code yet.

## 1. Open decisions

None.

## 2. Remaining planning steps

- [ ] **Repository setup:** set up the repository on `main` with the technology stack, with no tickets yet. Copy from the kivaro repository at `~/repositories/kivaro`:
  - the ESLint config and its 25 custom rules, from `packages/static-checks/`, including the `no-comments` rule
  - the server patterns: one folder per feature with fixed file suffixes (controller, request, service, domain, repository), the `AsyncLocalStorage` request context with the signed-in user, domain error classes mapped to HTTP status codes, Zod parsing of every environment variable at start, standard and sync columns, and test types split by file suffix (unit, api, boundary)
- [ ] **Feature roadmap:** load the approved Alpha 1 order onto a GitHub Project board, then delete this list. Creating the board needs the `project` scope: run `gh auth refresh -s project` in a terminal.
  1. TickTick tasks in: #1, #81, #17, #18, #20, #21, #22, #19, #71, #16, #67
  2. AI access: #90, #92
  3. Run a routine and see it: #6, #25, #11, #28, #31, #37, #38, #41, #2, #3
  4. Music in routines: #48, #49, #52
  5. Workouts and progressions: #46, #45, #26, #59, #62, #55
  6. The day runs from the calendar: #69, #7, #5, #64, #8, #14, #40, #15, #12, #9, #10, #24, #66, #4
  7. Polish: #39, #29, #30, #32, #43, #73, #74, #42, #44, #34, #36, #47, #75, #77, #80, #23, #60, #61, #63, #33, #53, #56, #50, #51, #79
- [ ] **First OpenSpec change.**
