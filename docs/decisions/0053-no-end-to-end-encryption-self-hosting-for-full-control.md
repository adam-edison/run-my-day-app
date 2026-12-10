# DR-0053: No End-to-End Encryption, with Self-Hosting for Full Control

**Status:** Accepted  
**Date:** 2026-11-30

## Context

Run My Day is offered as local hosting, self-hosting, and a later hosted version (DR-0049). In the hosted version, the operator runs the server that stores every user's data.

The server reads user data for these features:

- Sync resolves conflicts per field, and the server runs the same validation as the device (DR-0017, DR-0084).
- The server reads Google Calendar and receives Google push notifications (DR-0021, DR-0087).
- The server computes values that need activity log rows or metric entries older than 90 days (DR-0052).
- AI tools reach the data through the server's API.

End-to-end encryption options:

- Typed text encrypted: titles, notes, and metric values are encrypted on the device. IDs, times, statuses, and calendar events stay readable on the server.
- Only encrypted data on the server: the server stores and relays encrypted blobs, and devices resolve sync conflicts.

How established apps handle this:

- Todoist sends data over TLS and stores it on AWS. It offers no end-to-end encryption.
- TickTick promises not to sell or share user data. It offers no end-to-end encryption.
- Obsidian Sync encrypts end to end by default. A lost encryption password cannot be recovered.
- Apple's Advanced Data Protection leaves iCloud Mail, Contacts, and Calendar readable, to work with the global email, contacts, and calendar systems.

Example: a hosted user adds the task "Call Dr. Lee about test results." Without end-to-end encryption, the operator, or someone who breaks into the server, can read that title.

## Decision

- The server can read all user data in every hosting option.
- HTTPS protects data in transit.
- Disk encryption protects data at rest.
- Google refresh tokens stay encrypted with a server key, as DR-0029 states.
- Better Auth stores each password as a scrypt hash.
- Users who want full control of their data self-host.
- The README and the hosted version's pricing page point users who want full control to self-hosting.
- The privacy policy states that the operator never sells or shares user data.

Example: a user who keeps medical appointments in Run My Day self-hosts on a Mac mini at home. Only that user's devices and server have the data. A hosted user reads on the pricing page that the operator can read the data and never sells or shares it.

## Alternatives Considered

Typed text encrypted on the device, rejected:

- The server would not have the encryption password, so the REST API would return titles, notes, and metric values as encrypted text.
- AI tools would need a local program that has the encryption password to read or write titles.
- Reports over metric entries older than 90 days would need the device to download and decrypt them, online only.
- The server could check only the structure of a change, not the encrypted values.
- A lost encryption password would make the data on the server unreadable for everyone.
- Each new device would need the encryption password at setup.

Only encrypted data on the server, rejected:

- Devices would have to read Google Calendar. A locked phone or a closed tab runs no code, so a calendar change would be missed until a device opens. DR-0021 rejected device reads for this reason.
- DR-0017, DR-0021, and DR-0052 would be replaced.

## Rationale

- Self-hosting gives full control to the users who care most about security, without changes to sync, calendar reads, reports, or AI access.
- Todoist and TickTick, both established task apps, offer no end-to-end encryption.
- A scrypt hash cannot be turned back into the password.
- One code path serves every hosting option, as DR-0029 requires.

## Consequences

- The hosted version's operator can read every hosted user's data.
- Someone who gets both the database and the server's environment can read all user data.
- Hosted users must trust the operator and the privacy policy.
- Email addresses stay readable, because sign-in, password-reset emails, and Google sign-in need them.

## Assumptions

- Users who care most about security choose self-hosting. Not found in official sources as of 2026-11-30.
- Most users do not store their most sensitive information in a task app. Not found in official sources as of 2026-11-30.

## Sources

### [Security Policy: Todoist](https://www.todoist.com/security)

Retrieved 2026-11-30.

- Todoist sends data over TLS.

  > Specifically, we use TLS 1.2 and 1.3 secure channels …

- Todoist stores data on AWS.

  > We use Amazon Web Services (AWS) servers to host all user data.

### [Privacy Policy: TickTick](https://ticktick.com/privacy)

Retrieved 2026-11-30.

- TickTick promises not to sell or share user data.

  > TickTick will never sell your personal data to a third party, and we will never share data with third parties without your permission.

### [Security and privacy: Obsidian Help](https://obsidian.md/help/sync/security)

Retrieved 2026-11-30.

- Obsidian Sync's end-to-end encryption keeps notes from everyone, including Obsidian.

  > This guarantees that no one — not even the Obsidian team — can access your notes.

- A lost encryption password cannot be recovered.

  > We're not able to recover your password, or any encrypted data for you.

### [Advanced Data Protection for iCloud: Apple Platform Security](https://support.apple.com/guide/security/sec973254c5f)

Retrieved 2026-11-30.

- iCloud Mail, Contacts, and Calendar are not end-to-end encrypted, so they work with global systems.

  > Because of the need to interoperate with the global email, contacts, and calendar systems, iCloud Calendar, Contacts, and …

### [Security: Better Auth](https://better-auth.com/docs/reference/security)

Retrieved 2026-11-30.

- Better Auth hashes passwords with scrypt by default.

  > Better Auth uses the `scrypt` algorithm to hash passwords by default.
