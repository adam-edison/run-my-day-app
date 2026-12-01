# Planning Status

Repository: `/Users/aedison/repositories/run-my-day-app`, branch `main`. This is planning only: no code yet.

## 1. Open decisions

None.

## 2. Remaining planning steps

- [ ] **Payments:** the price and the billing period of the app subscription are not decided.
- [ ] **Local-first phone apps:** revise DR-0017 (sync), DR-0019 (alerts), DR-0021 (calendar), DR-0052 (history), and DR-0012 (web first). The phone apps work fully on one phone, read the phone's own calendar, and need no server.
- [ ] **Repository setup:** set up the repository on `main` with the technology stack, with no tickets yet. Copy from the kivaro repository at `~/repositories/kivaro`:
  - the ESLint config and its 25 custom rules, from `packages/static-checks/`, including the `no-comments` rule
  - the server patterns: one folder per feature with fixed file suffixes (controller, request, service, domain, repository), the `AsyncLocalStorage` request context with the signed-in user, domain error classes mapped to HTTP status codes, Zod parsing of every environment variable at start, standard and sync columns, and test types split by file suffix (unit, api, boundary)
- [ ] **Feature roadmap:** order the parent issues on the GitHub Project board, so the features needed first are built first.
- [ ] **First OpenSpec change.**
