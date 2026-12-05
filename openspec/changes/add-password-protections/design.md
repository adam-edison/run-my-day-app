# Design

## Context

- The server builds Better Auth in `apps/server/src/authentication/better-auth.client.ts`. Better Auth's own rate limit is on, with the in-memory store (DR-0040). Better Auth limits sign-in to 3 tries in 10 seconds for each client address and path.
- Better Auth's rate limit keys every count by client address and path. Better Auth has no count for each account.
- Better Auth's Have I Been Pwned plugin wraps password hashing on sign-up, password change, and password reset. When the check cannot run, the plugin always refuses the request. The plugin has no option to allow the request. The plugin module also exports `isPasswordCompromised`, which runs the same check and throws when the check cannot run.
- The check sends the first 5 characters of the password's SHA-1 hash to `api.pwnedpasswords.com`. The full password and the full hash never leave the server.
- Server settings are environment variables, checked with zod in `apps/server/src/config.ts`. Varlock reads `.env.schema`, and Doppler stores the values.
- Two checks report settings errors in the server image. Varlock checks the settings in `.env.schema` first, when `varlock/auto-load` is imported in `apps/server/src/instrument.ts` and `apps/server/src/main.ts`. Then the shared parser in `apps/server/src/settings.ts` checks each zod schema.
- On a problem, Varlock writes its report to stderr and exits the process. Varlock documents no way to add text to the report.
- Varlock documents an opt-in setting, `_VARLOCK_THROW_ON_LOAD_ERROR=1`, that makes `varlock/auto-load` throw the error instead of exiting.
- On a problem, the shared parser throws "Invalid server settings:" followed by zod's message for each setting.
- DR-0065 chooses the protections by the server visibility: private or public. The setting has no default value.
- Issue #141 is built before this change. #141 removes the install and update scripts. After #141, a self-hoster fills in `.env` and starts the containers with Docker Compose commands from `docs/self-hosting.md` (DR-0055).
- Boundary tests build the app in the test process with an Awilix container. A test can replace one service in the container with a fake.

## Goals / Non-Goals

**Goals:**

- Boundary tests cover each requirement without calling the real Have I Been Pwned service.
- One place decides each protection from the server visibility.

**Non-Goals:**

- Keeping the counts for each account across a server restart. Issue #121 moves counts to Redis.
- A screen to change the password. The app has none yet. Boundary tests send password changes to the API.

## Decisions

### The server visibility is part of the server config

`SERVER_VISIBILITY` becomes a required enum setting in the zod schema, with no `.default`. The config gets a `serverVisibility` field with the value `private` or `public`. The test config, the server process fixture, and the `.env` file that the self-hosting tests write set `private`. `.env.example` and `.env.schema` leave the value empty, so a new install does not start until a person chooses. The `.env.schema` entry declares `@type=enum(private, public)`, as the `LOG_FORMAT` entry does, so Varlock's report names an unknown visibility together with any other setting that Varlock checks.

### One line after every settings error says where to fix the settings

One line follows every settings error: fix each setting above in the server's settings, which are the `.env` file on a self-hosted server or Doppler in development, and `docs/settings.md` explains each setting.

- The shared settings parser adds the line after zod's message. Zod's message stays, because it shows each setting with a problem and its allowed values.
- The server sets Varlock's throw setting. A module that loads before `varlock/auto-load` catches Varlock's thrown error, writes Varlock's report and then the line to stderr, and exits with a non-zero code.
- A process test starts the server without `BETTER_AUTH_SECRET` and checks that the output ends with the line. A unit test checks that the parser's error for a missing `SERVER_VISIBILITY` ends with the line.

Alternative: a custom message for each setting, rejected. Each setting would need its own message, and a message would drift when the allowed values change.

Alternative: the line only on the parser's errors, rejected. A setting that Varlock checks, such as `BETTER_AUTH_SECRET`, would fail with no line that says where to fix it.

### One leaked-password check for both setups, built on the plugin's exported check

A new `LeakedPasswordClient` wraps `isPasswordCompromised` from Better Auth's plugin module. A Better Auth before hook on `/sign-up/email` and `/change-password` calls the client:

- A password change with no valid session: the hook skips the check, and Better Auth refuses the request. No request without a session reaches Have I Been Pwned.
- A leaked password: the hook refuses the request with a 400 response and the message "This password appears in a data leak. Choose a different password."
- A check that cannot run: the hook refuses the request on a public server, and lets the request through on a private server. The server logs the failure as a warning on both.
- A check that takes longer than 5 seconds counts as a check that cannot run. `LeakedPasswordClient` stops waiting after 5 seconds, so a slow service cannot hold a sign-up open.

Alternative: the plugin itself on a public server and a custom hook on a private server, rejected. Two code paths would check the same thing. The plugin cannot allow a request when the check fails.

Alternative: our own Have I Been Pwned request, rejected. The plugin's exported check already does the hash, the padding header, and the response parsing.

The container registers `LeakedPasswordClient`. Boundary tests replace the client with a fake that reports a leaked password, a safe password, or a failed check.

### A failed sign-in count for each email, in server memory

A new `FailedSignInCounter` stores the arrival time of each counted sign-in try for each email. The email is trimmed and lowercased before counting.

- Each try stops counting 15 minutes after it arrives. The counter keeps at most 5 arrival times for each email.
- A before hook on `/sign-in/email` refuses the request with a 429 response and the message "Too many sign-in tries. Try again later." when 5 counted tries for the email arrived in the last 15 minutes. Otherwise, the hook counts the try before Better Auth checks the password.
- An after hook on `/sign-in/email` clears the email's tries when the sign-in succeeds. A failed sign-in keeps its counted try.

Alternative: one count that starts over 15 minutes after the first try, rejected. Tries at the end of one window and the start of the next would let 9 tries through within 15 minutes.

The before hook checks and counts in one synchronous step. Node runs one step at a time, so overlapping sign-ins for one email cannot all pass the same count. A request that ends without reaching the after hook keeps its counted try, so an error never frees a try. Only a successful sign-in clears the count, and a failure that finishes later adds nothing.

The counter is a singleton in the container, so all requests in one server process share one count. One server process runs, as recorded in DR-0040. The limits of 5 tries and 15 minutes are the same on private and public servers.

Alternative: Better Auth's `customRules` for `/sign-in/email`, rejected. A custom rule changes the window and the maximum, but the count stays keyed by client address.

Alternative: express-rate-limit with a key from the email, rejected. express-rate-limit counts every request, not only failed sign-ins. The key would need the parsed request body before Better Auth reads it.

### Browser tests use a random password

`e2e/_fixtures/account.ts` builds each test account's password from a random UUID. A fixed password could be on the leaked-password list, and the private server in CI calls the real check.

## Risks / Trade-offs

- [An attacker can lock an account by failing sign-ins with its email] → Refused tries do not count, so the lock ends 15 minutes after the oldest counted try.
- [A server restart clears the failed sign-in counts] → Issue #121 moves counts to Redis. The threat model row keeps this gap under "What remains".
- [The counter grows with each email that fails a sign-in] → The counter removes arrival times older than 15 minutes each time the counter changes, and removes an email with no arrival times left.
- [Browser tests and development call the real Have I Been Pwned service] → A private server lets a sign-up through when the service cannot be reached, so an outage does not fail the tests.

## Migration Plan

- Before the server pull request merges, the user deletes `SERVER_SETUP` and sets `SERVER_VISIBILITY=private` in the Doppler `dev` and `prd` configs. The daily copy is reached only through Tailscale, so it is a private server.
- A server without the setting does not start, so a missed environment shows at once.
