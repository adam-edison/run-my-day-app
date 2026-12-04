# Threat Model

This document answers OWASP's four threat modeling questions for Run My Day. It is updated as the system changes, as recorded in DR-0034. Each OpenSpec change that touches authentication, sync, or Google tokens adds or updates rows here.

## 1. What is being built

- Clients: one Expo codebase for Android, iOS, and the web build in desktop Chromium (DR-0004, DR-0008).
- Client storage: expo-sqlite stores the schedule offline (DR-0016). On phones, the Better Auth session is stored in expo-secure-store.
- Server: Express 5 with PostgreSQL (DR-0035, DR-0039). Every table has a user ID and row-level security (DR-0029).
- Sync: clients upload changes from an outbox to the server (DR-0017). The server pushes notices to open clients over SSE (DR-0018).
- Google Calendar: the server stores each user's Google refresh token, encrypted, and reads the calendar (DR-0021). Google sends push notifications to a public HTTPS address on the server.
- Remote access: Tailscale Serve and Funnel expose the self-hosted server (DR-0025).
- Repository: public, under the MIT license (DR-0001). Secrets come from Doppler and are checked by Varlock (DR-0011).

## 2 and 3. What can go wrong, and what is done about it

Each decision is one of these:

- Fix: the remaining risk will be reduced.
- Accept: the remaining risk stays.
- Not decided: the user has not chosen.

| Threat and STRIDE type                                    | Example                                                                      | What is done now                                                                                                  | What remains                                                                                                        | Decision                                                       |
| --------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Password guessing (spoofing)                              | A script tries common passwords with one email.                              | The server allows 3 sign-in tries in 10 seconds from one client address.                                          | No limit counts tries per account. Many addresses can guess together. A server restart resets the count.            | Fix: add a limit per account                                   |
| Short password (spoofing)                                 | A user chooses a common 8-character password.                                | A password has 8 to 128 characters.                                                                               | OWASP recommends at least 15 characters without a second sign-in step. Common and leaked passwords are not refused. | Fix: require 16 to 128 characters, and refuse leaked passwords |
| Shared computer (spoofing)                                | The next person at a computer opens the app as the last user.                | Nothing.                                                                                                          | The app has no sign-out button. A session lasts 365 days after its last use.                                        | Fix: add sign-out                                              |
| Account lookup (information disclosure)                   | A script submits many emails to the sign-up form.                            | The sign-up limit slows each client address.                                                                      | The sign-up error shows that an email has an account.                                                               | Fix: add email confirmation (#120)                             |
| Account flooding (denial of service)                      | A script sends thousands of sign-ups per hour.                               | A setting limits the sign-ups per hour from one client address.                                                   | Many addresses can sign up together. A server restart resets the count.                                             | Not decided                                                    |
| Webhook spoofing (spoofing)                               | A script posts a fake calendar change notice.                                | Not built. The server will check the channel token that Google sends.                                             | A fake notice that passes the check will cause an extra incremental sync.                                           | Not decided                                                    |
| Sync replay (tampering)                                   | An old "task completed" upload is sent again.                                | Not built. The server will check that each upload belongs to the signed-in user.                                  | The user's own old upload can be sent again.                                                                        | Not decided                                                    |
| Sync flooding (denial of service)                         | A script sends thousands of uploads per minute.                              | Sync is not built. The server limits API requests per user or client address (DR-0040).                           | Many addresses can send requests together.                                                                          | Not decided                                                    |
| Stolen device with offline data (information disclosure)  | A thief opens the app on an unlocked phone and sees tomorrow's appointments. | Offline storage is not built. The device's disk encryption will protect the file.                                 | An unlocked phone or a copied file shows the schedule.                                                              | Accept (DR-0034)                                               |
| Stolen Google refresh token (information disclosure)      | A database leak exposes stored tokens.                                       | Google Calendar is not built. The tokens will be encrypted, and each will work only for its own client.           | A leaked token together with the Google client secret would work.                                                   | Not decided                                                    |
| Secrets in the public repository (information disclosure) | The Google client secret is committed by mistake.                            | Doppler stores the secrets. Varlock checks them. Betterleaks and GitHub secret scanning look for leaks (DR-0047). | A scanner can miss a secret.                                                                                        | Not decided                                                    |
| XSS in the web build (elevation of privilege)             | Script text in a task title runs in the browser.                             | React escapes rendered text.                                                                                      | A Content Security Policy is not built.                                                                             | Fix: add the policy (DR-0034)                                  |

No repudiation threat is recorded yet.

## 4. Was it good enough

- A security review runs before the paid hosted version takes other people's data. ASVS Level 2 is the checklist for the Express server and the web build. MASVS is the checklist for the Android and iOS apps.
- Accepted risk: a MASVS review flags the unencrypted SQLite file as weakness MASWE-0001, sensitive data stored unencrypted in private storage. A copied database file, such as one read on a rooted phone or taken from a backup, shows the schedule.
