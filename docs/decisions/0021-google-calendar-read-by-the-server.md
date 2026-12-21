# DR-0021: Google Calendar Read by the Server

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-18

## Context and Problem Statement

Run My Day reads each user's Google Calendar and never changes it. A locked phone app or a closed browser tab runs no code, and the hosted version must serve thousands of users. Which part of Run My Day reads the calendar?

## Considered Options

- The server
- Each device
- The web app in the browser

## Decision Outcome

Chosen option: "The server", because the server keeps reading the calendar while every app is closed.

### Consequences

- Good, because calendar events reach each device through sync, like any other change.
- Good, because the server reads a user's calendar only while that user has a live session, and signing out everywhere stops every read.
- Good, because each user connects Google Calendar once, on Google's consent screen.
- Good, because a self-hoster's own Google Cloud project counts requests only against that self-hoster's limits.
- Good, because a self-hoster's project in Personal mode needs no verification.
- Good, because the hosted version uses one Google Cloud project for all its users.
- Bad, because the server stores each user's refresh token. The token is encrypted at rest with a key from an environment variable, and the key is stored apart from the database and never in a database dump, as OWASP advises.
- Bad, because when the encryption key is lost, the stored tokens cannot be read, and each user must connect Google Calendar again.
- Bad, because the user must back up the environment file apart from the database dumps. When no key exists at install, the install step generates a random key and writes it to the local environment file.
- Bad, because reading Google Calendar events is a sensitive scope, so Google must verify the hosted app before it can take on more users than an unverified app may have.
- Bad, because a Google Cloud project in Testing status gets refresh tokens with a short fixed lifetime.
- Bad, because the first version supports only Google Calendar. Outlook and iCloud come later.

## Pros and Cons of the Options

### The server

- Good, because a web server application with the user's consent can read the calendar after the user has left the application.

### Each device

- Good, because the server would store no refresh tokens.
- Bad, because a locked phone or a closed tab runs no code, so a moved event would be missed.
- Bad, because requests from every device would count against the same project's request limit.

### The web app in the browser

- Good, because the server would store no refresh tokens.
- Bad, because Google's browser-only sign-in issues no refresh token.
- Bad, because a new access token needs a user gesture, such as a button press, each time the short-lived token expires, so the web app would lose calendar access during the day.

## Assumptions

- Requests from devices count against the same Google Cloud project's request limit as requests from the server. Not found in official sources as of 2026-11-28.
- With push notifications and the backup check (DR-0087), the calendar requests of every hosted user stay far below one Google Cloud project's request limit. Not found in official sources as of 2026-11-28.
- Refresh tokens of a self-hoster's project in Personal mode last longer than those of a project in Testing status. Not found in official sources as of 2026-11-28.

## Sources

### [Choose a user authorization model (Google Identity)](https://developers.google.com/identity/oauth2/web/guides/choose-authorization-model)

Retrieved 2026-12-01.

- The browser-only model issues no refresh token, and a new access token needs a user gesture.

  > Refresh token issued: No

  > A user gesture such as button press or clicking on a link is required to request and obtain a new, valid access token.

### [Use the token model (Google Identity)](https://developers.google.com/identity/oauth2/web/guides/use-token-model)

Retrieved 2026-12-01.

- Access tokens are short-lived.

  > By design, access tokens have a short lifetime.

### [Manage quotas | Google Calendar](https://developers.google.com/workspace/calendar/api/guides/quota)

Retrieved 2026-11-27.

- Each Google Cloud project has its own request limit.

  > The maximum number of requests your Cloud project can make in one minute.

### [Using OAuth 2.0 for Web Server Applications](https://developers.google.com/identity/protocols/oauth2/web-server)

Retrieved 2026-11-27.

- The server reads the calendar with the user's consent, while the user is not using the app.

  > A properly authorized web server application can access an API while the user interacts with the application or after the user has left the application.

### [Using OAuth 2.0 to Access Google APIs](https://developers.google.com/identity/protocols/oauth2)

Retrieved 2026-11-27.

- A Google Cloud project in Testing status gets refresh tokens that expire after 7 days.

  > A Google Cloud Platform project with an OAuth consent screen configured for an external user type and a publishing status of "Testing" is issued a refresh token expiring in 7 days …

### [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)

Retrieved 2026-11-27.

- Keys should be stored apart from the encrypted data.

  > Where possible, encryption keys should be stored in a separate location from encrypted data.

### [Sensitive scope verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification)

Retrieved 2026-11-27.

- Reading Google Calendar events is a sensitive scope.

  > Examples of sensitive scopes include reading events stored in Google Calendar …

### [Unverified apps - Google Cloud Platform Console Help](https://support.google.com/cloud/answer/7454865)

Retrieved 2026-11-27.

- An unverified app is limited in how many new users it can have.

  > will be limited to 100 new users until it is verified.

- An app in Personal mode needs no verification.

  > does not display the unverified app screen, and does not need to go through verification.
