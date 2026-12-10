# DR-0087: Google Calendar Push with a Backup Check

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

The server reads each user's Google Calendar (DR-0021). Run My Day must react to a calendar change within the limit that the non-functional requirements set, and every user of a Google Cloud project shares that project's request limit. How does the server learn about calendar changes?

## Considered Options

- Google push notifications, with a regular backup check
- A check of every calendar every minute
- Push notifications for the hosted version, and a check every minute for the self-hosted version

## Decision Outcome

Chosen option: "Google push notifications, with a regular backup check", because push uses requests only when a calendar changes, and the backup check finds a change when a push notification is lost.

### Consequences

- Good, because one way of reading changes serves the hosted and self-hosted versions.
- Good, because each check uses incremental sync, so it reads only the changes since the last check.
- Good, because the server also checks a user's calendars when the app is opened.
- Good, because the interval of the backup check is a server setting, so an operator can shorten it.
- Bad, because Google has no automatic renewal, so the server renews each watch before it expires.
- Bad, because the push address must use HTTPS, so a self-hosted server needs a public HTTPS address (DR-0025).
- Bad, because a lost push notification delays a change until the next backup check.

## Pros and Cons of the Options

### Google push notifications, with a regular backup check

- Good, because Google states that push notifications use the request limit far more efficiently than repeated checks.
- Bad, because Google states that push notifications are not fully reliable.

### A check of every calendar every minute

- Good, because the server would need no public HTTPS address and no watch renewals.
- Bad, because the checks use up the project's per-minute request limit as the number of users grows.
- Bad, because Google advises against checking every calendar repeatedly.

### Push notifications for the hosted version, and a check every minute for the self-hosted version

- Good, because a self-hosted server would need no public HTTPS address.
- Bad, because two ways to read changes would be built and tested.

## Assumptions

None.

## Sources

### [Manage quotas | Google Calendar](https://developers.google.com/workspace/calendar/api/guides/quota)

Retrieved 2026-11-27.

- Checking every calendar every minute uses up the project's per-minute request limit as users grow, and Google advises against it.

  > Avoid repeatedly polling every calendar of interest, which quickly consumes your quota.
  >
  > if your application has 5,000 users and polls each user's calendar once a minute, it requires a per-minute quota of at least 5,000 before doing any work.

- Push notifications use the request limit more efficiently.

  > Push notifications take more effort to set up, but they use your quota far more efficiently and provide a better user experience.

### [Push notifications | Google Calendar](https://developers.google.com/workspace/calendar/api/guides/push)

Retrieved 2026-11-27.

- Google sends a push notification to the server when a watched calendar changes.

  > Whenever a watched resource changes, the Google Calendar API notifies your application.

- The address for push notifications must use HTTPS.

  > This is your webhook callback URL, and it must use HTTPS.

- Push notifications are not fully reliable.

  > Notifications are not 100% reliable.

- The server must renew each watch before it expires.

  > Currently, there's no automatic way to renew a notification channel.

### [Synchronize resources efficiently | Google Calendar](https://developers.google.com/workspace/calendar/api/guides/sync)

Retrieved 2026-11-27.

- Incremental sync returns only the changes since the last check.

  > Incremental sync allows you to retrieve all the resources that have been modified since the last sync request.
