# DR-0033: Email, Password, and Google Sign-In, with Google Calendar Connected Separately

**Status:** Accepted  
**Date:** 2026-11-28

## Context

Better Auth is the authentication library. The server API uses oRPC. Clients work offline. They store data locally and queue changes in an outbox. The server reads Google Calendar and stores each user's refresh token. Run My Day is offered as local hosting, self-hosting, and a paid hosted version. Alpha 1 is for the developer's own use. Release 1 adds public store listings.

SSE (server-sent events) is the one-way push stream from the server to a device.

Better Auth facts:

- On phones, the Expo plugin stores the session data and cookies in expo-secure-store.
- The Expo client adds the cookie to auth requests itself.
- Custom requests must read the session cookie from SecureStore and add it to the request headers. This applies to oRPC calls and the SSE stream on phones.
- On phones, the session is cached in SecureStore. The app can read the cached session without a network request.
- Sessions expire after 7 days by default.
- Use of the session moves the expiry 7 days forward.
- With the cookie cache turned on, a revoked session may keep working until the cache expires.
- The docs do not describe offline behavior.

Passkeys resist phishing. Browsers and operating systems use a passkey only for the service that created it.

A browser `EventSource` sends cookies on same-origin requests by default. The web build is served from the same origin as the API.

A Google Cloud project in Testing status issues refresh tokens that expire after 7 days.

Example: the phone is offline while the user ticks off routine steps. Back online, the server rejects the session because the session was revoked. The queued ticks must still reach the server.

## Decision

Sign-in:

- Alpha 1 offers email and password sign-in and Google sign-in.
- Google sign-in uses the same Google Cloud project as the Google Calendar connection.
- Email and password sign-in stays available, so a self-hoster can sign in before setting up a Google Cloud project.

Google Calendar:

- Connecting Google Calendar is a separate step after sign-in.
- The step asks Google for the Calendar read scope.

Server address:

- The `BETTER_AUTH_URL` setting is the address where users reach the server. Better Auth builds the Google sign-in return address from this setting.
- Better Auth accepts sign-in and sign-up requests only from this origin.
- In dev, the setting is built from the worktree port, such as `http://localhost:3200` in worktree 2.
- In the daily copy and the hosted version, the setting is stored in Doppler, such as `https://<machine>.<tailnet>.ts.net`.
- Better Auth's origin check is on in every environment, including tests.

Example: a page on `https://attacker.example` sends a sign-up request to the server. Better Auth answers 403, because the origin is not the `BETTER_AUTH_URL` origin.

Sessions:

- Phones use Better Auth's Expo plugin with expo-secure-store.
- oRPC calls and the SSE stream on phones add the session cookie from SecureStore to the request headers.
- The web build uses same-site cookies.
- The session lifetime is 365 days. Each use of a session after Better Auth's update age, 1 day by default, moves its expiry to 365 days from that use.
- A session ends when the user signs out, or after 365 days without use.
- Browsers cap a cookie's lifetime at 400 days. Better Auth sets the session cookie's lifetime equal to the session lifetime and refuses a cookie lifetime over 400 days.
- In Alpha 1, signing out ends only the session on that device.
- Release 1 adds a settings screen that lists each signed-in device. The user can sign out one device or all other devices.

Offline expiry:

- While offline, the app keeps working on local data.
- The outbox keeps queued changes.
- When the device is back online and the server rejects the session, the app shows the sign-in screen.
- After sign-in, the outbox sends its queued changes.

Example: in Alpha 1, the user opens Run My Day on a new laptop and types an email and password. In settings, the user taps "Connect Google Calendar", and the Workout event appears.

## Alternatives Considered

Google sign-in only, with the Calendar scope added at sign-in or later, rejected:

- A self-hoster cannot sign in until their Google Cloud project works.
- A Google project in Testing status issues refresh tokens that expire after 7 days.
- Outlook and iCloud calendars come later. Sign-in would stay tied to Google after those arrive.

Passkeys, rejected (DR-0056):

- Passkeys on Expo native apps need extra setup.

Magic links, rejected:

- Magic links need an email sender. Self-hosters would have to configure one.

## Rationale

- Sign-in does not depend on a Google Cloud project. A self-hoster can sign in before setting up Google.
- Better Auth stores sessions on phones in expo-secure-store and sends them on each request.
- A device stays signed in however rarely it is used, such as an iPad opened once a month.
- A separate calendar step leaves room for Outlook and iCloud.

## Consequences

- Passwords can be reused or phished.
- A lost device stays signed in until the session is revoked.
- If the cookie cache is turned on, a revoked session may keep working until the cache expires.

## Assumptions

- A separate calendar step after sign-in leaves room to add Outlook and iCloud calendars later. Not found in official sources as of 2026-11-28.
- Better Auth supports passkey setup on Expo native apps. Not found in official sources as of 2026-11-28.
- When `BETTER_AUTH_URL` is the Tailscale address, sign-in from `http://localhost` on the server's own computer is refused. Not checked as of 2026-12-02.

## Sources

### [What are passkeys? | passkeys.dev](https://passkeys.dev/docs/intro/what-are-passkeys/)

Retrieved 2026-11-28.

- Browsers and operating systems use a passkey only for the service that created it.

  > browsers and operating systems enforce that passkeys are only ever used for the appropriate service.

### [HTML Standard: Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)

Retrieved 2026-11-28.

- An `EventSource` without `withCredentials` uses the Anonymous CORS state.

  > Let corsAttributeState be Anonymous.

### [HTML Standard: URLs and fetching](https://html.spec.whatwg.org/multipage/urls-and-fetching.html)

Retrieved 2026-11-28.

- The Anonymous CORS state sends credentials, such as cookies, on same-origin requests.

  > If corsAttributeState is Anonymous, set credentialsMode to "`same-origin`".

### [Expo Integration | Better Auth](https://www.better-auth.com/docs/integrations/expo)

Retrieved 2026-11-27.

- expo-secure-store stores the session data and cookies.

  > This is used to store the session data and cookies securely.

- The Expo client adds cookies to auth requests itself.

  > stores cookies securely and automatically adds them to the headers of your auth requests.

- Custom requests must add the cookie by hand.

  > retrieve the session cookie from `SecureStore` and manually add it to your request headers.

- The session is cached on the device.

  > On native, the session data will be cached in SecureStore.

### [Session Management | Better Auth](https://www.better-auth.com/docs/concepts/session-management)

Retrieved 2026-11-27.

- Sessions expire after 7 days by default.

  > The session expires after 7 days by default.

- Use of the session extends it.

  > the session expiration is updated to the current time plus the `expiresIn` value.

- With the cookie cache, a revoked session can keep working for a while.

  > revoked sessions may remain active on other devices until the cookie cache expires.

### [Options | Better Auth](https://www.better-auth.com/docs/reference/options)

Retrieved 2026-12-01.

- Better Auth advises setting the base URL explicitly.

  > Relying on request inference is not recommended. For security and stability, always set `baseURL` explicitly

- Better Auth trusts the base URL's origin by default.

  > By default, Better Auth trusts the base URL of your app

### [Google | Better Auth](https://www.better-auth.com/docs/authentication/google)

Retrieved 2026-12-01.

- Google sign-in needs the base URL for its return address.

  > You must configure the `baseURL` to avoid `redirect_uri_mismatch` errors.

### [Using OAuth 2.0 to Access Google APIs](https://developers.google.com/identity/protocols/oauth2)

Retrieved 2026-11-27.

- A Testing project gets refresh tokens that expire in 7 days.

  > A Google Cloud Platform project with an OAuth consent screen configured for an external user type and a publishing status of "Testing" is issued a refresh token expiring in 7 days …
