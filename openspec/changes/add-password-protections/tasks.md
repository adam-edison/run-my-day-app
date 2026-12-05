# Tasks

## 1. Server visibility setting

- [ ] 1.1 Add the required `SERVER_VISIBILITY` setting (`private` or `public`) with no default to the server config, and verify with unit tests that the server reads each value and refuses a missing or unknown value
- [ ] 1.2 Add the line that says where to fix the settings after the shared parser's errors and after Varlock's report. Verify with a unit test that the error for a missing `SERVER_VISIBILITY` ends with the line, and with a process test that a server started without `BETTER_AUTH_SECRET` and with `SERVER_VISIBILITY=internal` prints Varlock's report, naming both settings, followed by the line
- [ ] 1.3 Set `private` in the server test config, the server process fixture, and the `.env` file that the self-hosting tests write, and verify that `npm run check` and `npm run test:self-hosting` pass
- [ ] 1.4 Document `SERVER_VISIBILITY` in `.env.schema` with `@type=enum(private, public)` and an empty value, and in `.env.example` with an empty value, and in `docs/settings.md` and `README.md`. In the install and update steps of `docs/self-hosting.md`, tell the self-hoster to choose `private` or `public` before starting the server. Verify that `npm run check` passes
- [ ] 1.5 Give the user the Doppler commands that delete `SERVER_SETUP` and set `SERVER_VISIBILITY=private` in `dev` and `prd`, and verify that `npm run settings:check` and `npm run test:e2e` pass after the user runs them

## 2. Leaked passwords

- [ ] 2.1 Build each browser test account's password from a random UUID in `e2e/_fixtures/account.ts`, and verify that `npm run test:e2e` passes
- [ ] 2.2 Add `LeakedPasswordClient` around Better Auth's `isPasswordCompromised` with a 5-second time limit, register the client in the container, and add a fake for tests. Verify with a unit test that a check slower than 5 seconds reports a check that cannot run
- [ ] 2.3 Add the before hook on sign-up and password change, and verify with boundary tests that a leaked password is refused at sign-up and at a password change, that a safe password creates the account, and that a password change with no session never calls the leaked-password client
- [ ] 2.4 Verify with boundary tests that a failed check refuses the sign-up on a public server and creates the account on a private server
- [ ] 2.5 Mark the "Short password" row in `docs/architecture/threat-model.md` as done, and verify that `npm run check` passes

## 3. Failed sign-ins for each account

- [ ] 3.1 Add `FailedSignInCounter` with a clock that tests can set, and verify with unit tests the 6th try, the reset after a success, the trimmed and lowercased email, tries spread across 15 minutes, and each try that stops counting 15 minutes after it arrives
- [ ] 3.2 Add the before and after hooks on email sign-in, and verify with boundary tests that the 6th sign-in is refused even with the correct password, that failures from different client addresses share one count, that 10 overlapping sign-ins from different client addresses get at most 5 wrong-password answers, and that an email with no account gets the same refusal
- [ ] 3.3 Mark the "Password guessing" row in `docs/architecture/threat-model.md` as done, keep the server restart gap under "What remains", and verify that `npm run check` passes

## Workflow follow-up

- Archive the change after the last pull request merges.
- Ask the user for approval to close #131.
