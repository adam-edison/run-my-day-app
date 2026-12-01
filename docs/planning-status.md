# Planning Status

Repository: `/Users/aedison/repositories/run-my-day-app`, branch `main`. This is planning only: no code yet.

## 1. Open decisions

None.

## 2. Remaining planning steps

- [ ] **Repository setup:** set up the repository on `main` with the technology stack, with no tickets yet. Copy from the kivaro repository at `~/repositories/kivaro`:
  - the ESLint config and its 25 custom rules, from `packages/static-checks/`, including the `no-comments` rule
  - the prose rules are left out: `no-bare-pronouns`, `no-forbidden-words`, `no-run-on-sentences`, their Markdown versions, `no-step-kind-comments`, and `no-skill-step-numbers-markdown`. ESLint does not lint Markdown
  - development runs as kivaro does: `npm run dev` exports the web build, then starts the server, and each code change needs a restart by hand
  - every file copied from kivaro is changed to fit this project's decisions before it is committed
  - a script builds the server image on the developer's Mac and tags it with a version, so the developer's daily copy runs that image with Docker Compose until the release pipeline publishes images
  - the server patterns: one folder per feature with fixed file suffixes (controller, request, service, domain, repository), the `AsyncLocalStorage` request context with the signed-in user, domain error classes mapped to HTTP status codes, Zod parsing of every environment variable at start, standard and sync columns, and test types split by file suffix (unit, api, boundary)
- [ ] **First OpenSpec change.**
