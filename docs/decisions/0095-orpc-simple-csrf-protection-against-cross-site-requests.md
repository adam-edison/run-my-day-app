# DR-0095: oRPC's Simple CSRF Protection Against Cross-Site Requests

**Status:** Accepted  
**Date:** 2026-12-08

## Context and Problem Statement

The browser sends the session cookie with requests, including requests that another origin on the same site starts. How does the server refuse a cross-site request that would change or read a user's data through the API?

## Considered Options

- oRPC's Simple CSRF Protection plugin, which requires a custom request header
- The session cookie's SameSite setting alone
- A server check of the browser's Fetch Metadata headers, with an origin check as the fallback

## Decision Outcome

Chosen option: "oRPC's Simple CSRF Protection plugin, which requires a custom request header", because it is the API library's own protection and needs no stored token.

### Consequences

- Good, because another website cannot add the required header.
- Good, because every new API action is protected unless it is deliberately excluded.
- Bad, because every client of the API must send the header, including later AI tools and scripts.
- Bad, because the health check is left unprotected so that Docker can call it.

## Pros and Cons of the Options

### oRPC's Simple CSRF Protection plugin, which requires a custom request header

- Good, because a custom request header suits API endpoints and needs no token.
- Good, because a browser first asks the server's permission before it sends another origin's request with a custom header.

### The session cookie's SameSite setting alone

- Good, because no code is added.
- Bad, because SameSite does not replace a CSRF defense in most deployments.
- Bad, because a request from another subdomain of the same site still counts as same-site.

### A server check of the browser's Fetch Metadata headers, with an origin check as the fallback

- Bad, because it also needs an origin check as a fallback for older browsers, which the server would build itself.

## Assumptions

None.

## Sources

### [Cross-Site Request Forgery Prevention Cheat Sheet | OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

Retrieved 2026-12-08.

- A custom request header suits API endpoints and needs no token.

  > A user-friendly defense that is particularly well suited for AJAX or API endpoints is the use of a custom request header. No token is needed for this approach.

- A browser preflights a request with a custom header.

  > This defense relies on the CORS preflight mechanism which sends an `OPTIONS` request to verify CORS compliance with the destination server. All modern browsers designate requests with custom headers as "to be preflighted".

- SameSite does not replace a CSRF defense.

  > `SameSite` is useful as a defense-in-depth control but it does not replace a proper CSRF defense in most deployments.

- SameSite treats another subdomain as same-site.

  > A cookie set on `app.example.com` with any `SameSite` value is still considered "same-site" when the request originates from `anything.example.com`.

- Fetch Metadata needs a fallback.

  > Because some legacy browsers do not send `Sec-Fetch-*` headers, a fallback to standard origin verification headers is a mandatory requirement for any Fetch Metadata implementation.

### [Simple CSRF Protection Plugin | oRPC](https://v1.orpc.dev/docs/plugins/simple-csrf-protection)

Retrieved 2026-12-08.

- The plugin is oRPC's CSRF protection.

  > This plugin adds basic Cross-Site Request Forgery (CSRF) protection to your oRPC application. It helps ensure that requests to your procedures originate from JavaScript code, not from other sources like standard HTML forms or direct browser navigation.
