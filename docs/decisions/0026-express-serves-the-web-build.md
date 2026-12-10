# DR-0026: Express Serves the Web Build

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-05

## Context and Problem Statement

The Expo web export produces static files that must be served from somewhere. expo-sqlite on the web needs cross-origin isolation headers on each file, a service worker must be on the same origin as the page, and the user's devices reach a local or self-hosted server over Tailscale (DR-0025). Where is the web build served from?

## Considered Options

- The Express server
- A static host on another origin, such as Cloudflare Pages or Netlify
- GitHub Pages

## Decision Outcome

Chosen option: "The Express server", because Express can set the cross-origin isolation headers on each file, and the app and the API then share one origin.

### Consequences

- Good, because one origin needs no CORS setup for API calls.
- Good, because the app is reachable wherever the server is reachable, including inside a private tailnet.
- Good, because a self-hoster deploys one thing.
- Bad, because the Express process also serves the static files.
- Bad, because the hosted version has no CDN. A CDN may be added later, if load times require it.

## Pros and Cons of the Options

### The Express server

- Good, because Express serves static files and can set custom headers on each file.

### A static host on another origin, such as Cloudflare Pages or Netlify

- Good, because the host would serve the static files, so the Express process would serve only the API.
- Bad, because the app and the API would be on different origins, so the server would need CORS.
- Bad, because a public site cannot reach a server that is private inside a tailnet unless the device runs Tailscale.
- Bad, because each self-hoster would need an account with the host.

### GitHub Pages

- Good, because GitHub Pages hosts static files straight from the repository.
- Bad, because GitHub Pages cannot set custom HTTP headers, so expo-sqlite cannot work on the web without the cross-origin isolation headers.
- Bad, because the app and the API would be on different origins.

## Assumptions

None.

## Sources

### [SQLite | Expo Documentation](https://docs.expo.dev/versions/latest/sdk/sqlite/)

Retrieved 2026-11-27.

- A deployed web build needs cross-origin isolation headers.

  > If you deploy your app to web hosting services, you will also need to add the …
  >
  > `Cross-Origin-Embedder-Policy` and `Cross-Origin-Opener-Policy` headers to your web server.

### [express() | Express 5.x API Reference](https://expressjs.com/en/5x/api/express/)

Retrieved 2026-11-28.

- Express can serve static files.

  > This is a built-in middleware function in Express. It serves static files and is based on serve-static.

- Express can set custom headers on each static file.

  > For this option, specify a function to set custom response headers. Alterations to the headers must occur synchronously.

### [What is GitHub Pages? (GitHub)](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

Retrieved 2026-12-06.

- GitHub Pages hosts static files straight from a repository.

  > GitHub Pages is a static site hosting service that takes HTML, CSS, and JavaScript files straight from a repository

### [HTTP Headers (e.g. Content-Security-Policy) on Pages | GitHub Community](https://github.com/orgs/community/discussions/54257)

Retrieved 2026-11-28.

- GitHub Pages does not support custom HTTP headers.

  > We don't support this feature today so a `meta` tag unfortunately is the only way.

### [Cross-Origin-Embedder-Policy | MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cross-Origin-Embedder-Policy)

Retrieved 2026-11-27.

- Cross-origin API calls need CORS.

  > a cross-origin resource requested in `cors` mode must support (and be permitted by) CORS.

### [ServiceWorkerContainer.register() | MDN](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register)

Retrieved 2026-11-27.

- The service worker must be on the same origin as the page.

  > The `scriptURL` and scope are not same-origin with the registering page.
