# Design

## Context

- The server builds Better Auth in `apps/server/src/authentication/better-auth.client.ts`. Better Auth's own rate limit is on, with the in-memory store (DR-0040). Better Auth limits sign-in to 3 tries in 10 seconds for each client address and path.
- Better Auth's rate limit keys every count by client address and path. Better Auth has no count for each account.
- Better Auth's Have I Been Pwned plugin wraps password hashing on sign-up, password change, and password reset. When the check cannot run, the plugin always refuses the request. The plugin has no option to allow the request. The plugin module also exports `isPasswordCompromised`, which runs the same check and throws when the check cannot run.
- The check sends the first 5 characters of the password's SHA-1 hash to `api.pwnedpasswords.com`. The full password and the full hash never leave the server.
- Server settings are environment variables, checked with zod in `apps/server/src/config.ts`. Varlock reads `.env.schema`, and Doppler stores the values.
- Boundary tests build the app in the test process with an Awilix container. A test can replace one service in the container with a fake.

## Goals / Non-Goals

**Goals:**

- Boundary tests cover each requirement without calling the real Have I Been Pwned service.
- One place decides each protection from the server setup.

**Non-Goals:**

- Keeping the counts for each account across a server restart. Issue #121 moves counts to Redis.
- A screen to change the password. The app has none yet. Boundary tests send password changes to the API.

## Decisions

### The server setup is part of the server config

`SERVER_SETUP` becomes a required enum setting in the zod schema. The config gets a `serverSetup` field with the value `one-user` or `many-user`. The test config and the server process fixture set `one-user`.

### One leaked-password check for both setups, built on the plugin's exported check

A new `LeakedPasswordClient` wraps `isPasswordCompromised` from Better Auth's plugin module. A Better Auth before hook on `/sign-up/email` and `/change-password` calls the client:

- A password change with no valid session: the hook skips the check, and Better Auth refuses the request. No request without a session reaches Have I Been Pwned.
- A leaked password: the hook refuses the request with a 400 response and the message "This password appears in a data leak. Choose a different password."
- A check that cannot run: the hook refuses the request in the many-user setup, and lets the request through in the one-user setup. The server logs the failure as a warning in both setups.
- A check that takes longer than 5 seconds counts as a check that cannot run. `LeakedPasswordClient` stops waiting after 5 seconds, so a slow service cannot hold a sign-up open.

Alternative: the plugin itself in the many-user setup and a custom hook in the one-user setup, rejected. Two code paths would check the same thing. The plugin cannot allow a request when the check fails.

Alternative: our own Have I Been Pwned request, rejected. The plugin's exported check already does the hash, the padding header, and the response parsing.

The container registers `LeakedPasswordClient`. Boundary tests replace the client with a fake that reports a leaked password, a safe password, or a failed check.

### A failed sign-in count for each email, in server memory

A new `FailedSignInCounter` stores the arrival time of each counted sign-in try for each email. The email is trimmed and lowercased before counting.

- Each try stops counting 15 minutes after it arrives. The counter keeps at most 5 arrival times for each email.
- A before hook on `/sign-in/email` refuses the request with a 429 response and the message "Too many sign-in tries. Try again later." when 5 counted tries for the email arrived in the last 15 minutes. Otherwise, the hook counts the try before Better Auth checks the password.
- An after hook on `/sign-in/email` clears the email's tries when the sign-in succeeds. A failed sign-in keeps its counted try.

Alternative: one count that starts over 15 minutes after the first try, rejected. Tries at the end of one window and the start of the next would let 9 tries through within 15 minutes.

The before hook checks and counts in one synchronous step. Node runs one step at a time, so overlapping sign-ins for one email cannot all pass the same count. A request that ends without reaching the after hook keeps its counted try, so an error never frees a try. Only a successful sign-in clears the count, and a failure that finishes later adds nothing.

The counter is a singleton in the container, so all requests in one server process share one count. One server process runs, as recorded in DR-0040. The limits of 5 tries and 15 minutes are the same in both setups.

Alternative: Better Auth's `customRules` for `/sign-in/email`, rejected. A custom rule changes the window and the maximum, but the count stays keyed by client address.

Alternative: express-rate-limit with a key from the email, rejected. express-rate-limit counts every request, not only failed sign-ins. The key would need the parsed request body before Better Auth reads it.

### Browser tests use a random password

`e2e/_fixtures/account.ts` builds each test account's password from a random UUID. A fixed password could be on the leaked-password list, and the one-user setup in CI calls the real check.

## Risks / Trade-offs

- [An attacker can lock an account by failing sign-ins with its email] → Refused tries do not count, so the lock ends 15 minutes after the oldest counted try.
- [A server restart clears the failed sign-in counts] → Issue #121 moves counts to Redis. The threat model row keeps this gap under "What remains".
- [The counter grows with each email that fails a sign-in] → The counter removes arrival times older than 15 minutes each time the counter changes, and removes an email with no arrival times left.
- [Browser tests and development call the real Have I Been Pwned service] → The one-user setup lets a sign-up through when the service cannot be reached, so an outage does not fail the tests.

## Migration Plan

- Before the server pull request merges, the user adds `SERVER_SETUP` in Doppler: `one-user` for development and CI, and the value for each other environment.
- A server without the setting does not start, so a missed environment shows at once.
