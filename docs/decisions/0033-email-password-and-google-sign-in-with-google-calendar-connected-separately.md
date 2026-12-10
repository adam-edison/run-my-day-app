# DR-0033: Email, Password, and Google Sign-In, with Google Calendar Connected Separately

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-05

## Context and Problem Statement

Better Auth handles sign-in and sessions, and the server reads Google Calendar with each user's refresh token (DR-0021). Run My Day is offered as local hosting, self-hosting, and a paid hosted version, and a self-hoster creates their own Google Cloud project. How do users sign in?

## Considered Options

- Email and password sign-in and Google sign-in, with Google Calendar connected in a separate step
- Google sign-in only, with the Calendar scope added at sign-in or later
- Passkeys
- Magic links

## Decision Outcome

Chosen option: "Email and password sign-in and Google sign-in, with Google Calendar connected in a separate step", because sign-in then does not depend on a Google Cloud project, so a self-hoster can sign in before setting up Google.

### Consequences

- Good, because Google sign-in uses the same Google Cloud project as the Google Calendar connection.
- Good, because a separate calendar step leaves room for Outlook and iCloud calendars.
- Good, because on phones, Better Auth's Expo plugin keeps the session in expo-secure-store and adds the cookie to each auth request.
- Good, because the web build uses same-site cookies, and an `EventSource` sends cookies on same-origin requests, so the SSE stream is signed in too.
- Good, because sessions last a long time and each use extends them, so a rarely used device, such as an iPad opened once a month, stays signed in.
- Good, because when the server rejects a session after the device was offline, the outbox keeps its queued changes and sends them after the user signs in again.
- Bad, because passwords can be reused or phished.
- Bad, because a lost device stays signed in until the session is revoked.
- Bad, because the list of signed-in devices, with sign-out of one device or of all other devices, comes only in Release 1.

## Pros and Cons of the Options

### Email and password sign-in and Google sign-in, with Google Calendar connected in a separate step

- Good, because email and password sign-in works before any Google Cloud project exists.

### Google sign-in only, with the Calendar scope added at sign-in or later

- Bad, because a self-hoster cannot sign in until their Google Cloud project works.
- Bad, because a Google Cloud project in Testing status issues refresh tokens with a short fixed lifetime.
- Bad, because sign-in would stay tied to Google after Outlook and iCloud calendars arrive.

### Passkeys

- Good, because browsers and operating systems use a passkey only for the service that created it, so passkeys resist phishing.
- Bad, because passkeys on Expo native apps need extra setup (DR-0056).

### Magic links

- Bad, because magic links need an email sender, and self-hosters would have to configure one.

## Assumptions

- A separate calendar step after sign-in leaves room to add Outlook and iCloud calendars later. Not found in official sources as of 2026-11-28.
- Better Auth supports passkey setup on Expo native apps. Not found in official sources as of 2026-11-28.

## Sources

### [Expo Integration | Better Auth](https://www.better-auth.com/docs/integrations/expo)

Retrieved 2026-11-27.

- expo-secure-store stores the session data and cookies.

  > This is used to store the session data and cookies securely.

- The Expo client adds cookies to auth requests itself.

  > stores cookies securely and automatically adds them to the headers of your auth requests.

### [Session Management | Better Auth](https://www.better-auth.com/docs/concepts/session-management)

Retrieved 2026-11-27.

- Use of the session extends it.

  > the session expiration is updated to the current time plus the `expiresIn` value.

### [HTML Standard: Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)

Retrieved 2026-11-28.

- An `EventSource` without `withCredentials` uses the Anonymous CORS state.

  > Let corsAttributeState be Anonymous.

### [HTML Standard: URLs and fetching](https://html.spec.whatwg.org/multipage/urls-and-fetching.html)

Retrieved 2026-11-28.

- The Anonymous CORS state sends credentials, such as cookies, on same-origin requests.

  > If corsAttributeState is Anonymous, set credentialsMode to "`same-origin`".

### [What are passkeys? | passkeys.dev](https://passkeys.dev/docs/intro/what-are-passkeys/)

Retrieved 2026-11-28.

- Browsers and operating systems use a passkey only for the service that created it.

  > browsers and operating systems enforce that passkeys are only ever used for the appropriate service.

### [Using OAuth 2.0 to Access Google APIs](https://developers.google.com/identity/protocols/oauth2)

Retrieved 2026-11-27.

- A project in Testing status gets refresh tokens that expire in 7 days.

  > A Google Cloud Platform project with an OAuth consent screen configured for an external user type and a publishing status of "Testing" is issued a refresh token expiring in 7 days …
