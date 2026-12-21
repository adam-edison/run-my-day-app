# Architecture Principles

"Applied by" lists the design choices that put a principle into the code. "Checked by" lists the automatic checks and review steps that catch code that breaks the principle.

## Single source of truth

Each piece of information is defined once. Every other place refers to that definition. Near-copies are not allowed.

- Applied by:
  - One SQLite schema and one set of queries serve every platform (DR-0016).
  - The device and the server share one validation from the core package (DR-0017).
  - The repository has one version for the app and the server (DR-0090).
  - A repository maps its table rows to a shared definition when the app exchanges that data (DR-0094).
- Checked by:
  - jscpd fails any copied block in code, documentation, or specs, except in test files (DR-0060).

## Zero-trust validation

Data is validated at every boundary with a zero-trust policy.

- Applied by:
  - Zod 4 schemas validate data (DR-0037).
  - The device validates each change with the server's validation (DR-0017).
  - Every server procedure is defined in an oRPC contract with input and output schemas (DR-0061).
  - Google responses are parsed with Zod schemas in one module (DR-0061).
- Checked by:
  - A test fails when any operation in the OpenAPI document has no request or response schema (DR-0061).
  - A test checks that malformed Google responses are rejected (DR-0061).

## Database integrity

The database enforces data integrity.

- Applied by:
  - Every user-owned table has a user ID and row-level security from the first migration (DR-0029).
  - The server connects as an app role that does not own the tables (DR-0062).
- Checked by:
  - Boundary tests check row security on every user-owned table, the app role's privileges, and cross-user access (DR-0073).
  - The server refuses to start unless it is connected as the app role (DR-0062).

## Static enforcement

Architecture patterns are enforced by static code analysis.

- Applied by:
  - ESLint Boundaries enforces the import rules (DR-0042).
  - Knip finds unused files, exports, and dependencies (DR-0043).
  - actionlint and zizmor check the workflow files (DR-0048).
- Checked by:
  - Lint runs before each commit (DR-0045).
  - Lint is a required check in CI (DR-0030).

## Generated documentation

Documentation is generated from code where possible.

- Applied by:
  - The server builds the OpenAPI document and the API reference from the oRPC contract when it runs (DR-0057).
- Checked by:
  - A test builds the OpenAPI document on every pull request and fails when an operation has no schema (DR-0061).

## Fast development and testing

Development and testing are both fast.

- Applied by:
  - Related Vitest and Jest tests run before each commit. All of them except the unchanged boundary tests run on each pull request (DR-0006, DR-0007, DR-0045).
  - Slow device tests and every boundary test run nightly (DR-0030).
- Checked by:
  - A unit test that runs longer than 1,000 ms fails (DR-0063).
  - A pull request job that runs longer than 10 minutes is cancelled (DR-0063).

## Minimal tooling

A tool or abstraction is added only when a current need requires it.

- Applied by:
  - TanStack Query is not used (DR-0020).
  - Sync runs on the existing server (DR-0017).
  - An external rate-limit store is added only with a second server (DR-0040).
- Checked by:
  - Knip finds unused dependencies (DR-0043).

## Discoverable code

The codebase is organized so that the code for any behavior is easy to find.

- Applied by:
  - The server is layered into controller, service, repository, and domain (DR-0042).
  - Platform code is in platform-specific files (DR-0004).
- Checked by:
  - ESLint Boundaries enforces the layers (DR-0042).

## Human review

Every line of code and documentation is reviewed by a human, with no exceptions.

- Applied by:
  - The developer reviews and merges each pull request.
- Checked by:
  - Claude Code denies `gh pr merge` and `--admin` for agents.

## One codebase

One codebase serves Android, iOS, and web, with as close to feature parity as possible.

- Applied by:
  - One Expo codebase serves Android, iOS, and web (DR-0004).
  - No web-only shortcuts are taken (DR-0012).
- Checked by:
  - Playwright tests the web build (DR-0009).
  - Maestro tests Android and iOS (DR-0010).
  - Both run nightly and before each release (DR-0030).

## Event-driven client state

Client behavior changes only in response to events. Components only display state and send events.

- Applied by:
  - XState actors hold the behavior and change only on events, and React state holds plain values such as a field's text (DR-0005).
- Checked by:
  - ESLint Boundaries rejects XState imports outside the core package, and XState React binding imports outside client hooks (DR-0042).
  - Component tests check the events each component sends (DR-0077).
