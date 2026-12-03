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

## 2. What can go wrong

| STRIDE type            | Threat                                                                         | Example                                                                         |
| ---------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Spoofing               | Webhook spoofing: someone posts fake notifications to the Google push address. | A script posts a fake calendar change notice to the server.                     |
| Spoofing               | Password guessing: someone tries many passwords for an account.                | A script tries a list of common passwords with one email.                       |
| Denial of service      | Account flooding: someone creates many accounts.                               | A script sends thousands of sign-ups per hour.                                  |
| Tampering              | Sync endpoint abuse: someone replays outbox uploads.                           | An old "task completed" upload is sent again.                                   |
| Information disclosure | Stolen device with offline data.                                               | A thief opens Run My Day on an unlocked phone and sees tomorrow's appointments. |
| Information disclosure | Stolen Google refresh token.                                                   | A database leak exposes stored tokens.                                          |
| Information disclosure | Secrets in the public repository.                                              | The Google client secret is committed by mistake.                               |
| Denial of service      | Sync endpoint abuse: someone floods outbox uploads.                            | A script sends thousands of uploads per minute.                                 |
| Elevation of privilege | XSS in the web build: an injected script acts as the signed-in user.           | Script text in a task title runs in the browser.                                |

No repudiation threat is recorded yet.

## 3. What is done about it

| Threat                           | Response                                                                                                                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Webhook spoofing                 | The server checks the channel token that Google sends in the `X-Goog-Channel-Token` header. A fake notification only causes an extra incremental sync.                                  |
| Password guessing                | The server allows 3 sign-in tries in 10 seconds from one client address. Guesses from many addresses are not limited together.                                                          |
| Account flooding                 | A setting limits the sign-ups per hour from one client address.                                                                                                                         |
| Sync endpoint abuse              | express-rate-limit limits requests (DR-0040). The server checks that each upload belongs to the signed-in user.                                                                         |
| Stolen device with offline data  | The device's built-in disk encryption protects the SQLite file. The app adds no encryption of its own, because the app has the key on an unlocked device.                               |
| Stolen Google refresh token      | The tokens are encrypted. A refresh token for a confidential client works only for the client it was issued to. A leaked token together with the Google client secret would still work. |
| Secrets in the public repository | Doppler stores the secrets, Varlock checks them, and Betterleaks and GitHub secret scanning look for leaks (DR-0047).                                                                   |
| XSS in the web build             | React escapes rendered text. A Content Security Policy limits which scripts run.                                                                                                        |

## 4. Was it good enough

- A security review runs before the paid hosted version takes other people's data. ASVS Level 2 is the checklist for the Express server and the web build. MASVS is the checklist for the Android and iOS apps.
- Accepted risk: a MASVS review flags the unencrypted SQLite file as weakness MASWE-0001, sensitive data stored unencrypted in private storage. A copied database file, such as one read on a rooted phone or taken from a backup, shows the schedule.
