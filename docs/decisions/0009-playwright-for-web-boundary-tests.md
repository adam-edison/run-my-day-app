# DR-0009: Playwright for Web Boundary Tests

**Status:** Accepted  
**Date:** 2026-11-27

## Context

The web build runs in a browser, with a service worker for offline use. Code written only for the web runs only in a browser. Jest and Vitest run in Node. They can't test the service worker, browser storage, or browser audio.

Playwright's request routing does not see requests that the service worker handles. Requests for an updated service worker script can't be routed.

## Decision

Playwright tests the exported Expo web build in a real browser, against the real server. It covers:

- the service worker, and offline use with the network turned off
- sync of changes made offline after the connection returns
- code written only for the web

Playwright tests run in Chromium, the only browser engine Run My Day supports on desktop.

- Offline tests turn off the network and keep the service worker on.
- Tests that intercept requests block the service worker.
- Service worker update tests run against the real server.

Playwright tests run on a schedule in GitHub Actions and before a release.

Example: a Playwright test turns off the network and makes a change in the web build. The test then turns the network back on and checks that the change syncs to the real server.

## Alternatives Considered

Cypress, rejected:

- Its documented offline recipe fakes the browser's online status and fails requests.
- That recipe does not turn off the browser's real network.
- Cypress has no built-in offline switch. A built-in offline mode is still an open feature request.

Jest with jsdom, rejected:

- jsdom has no real audio.

## Rationale

- The service worker and browser APIs run in a real browser as they do for users.
- Playwright turns the network off and on for a whole browser context. Offline tests keep the service worker on, and cached files and queued changes are tested as users meet them.

## Consequences

- Playwright tests are slow, so they don't run on every commit.
- Service worker tests run in Chromium only.

## Assumptions

- jsdom has no service worker. Not found in official sources as of 2026-11-28.

## Sources

### [BrowserContext | Playwright](https://playwright.dev/docs/api/class-browsercontext)

Retrieved 2026-11-27.

- Playwright turns the network off and on for a whole browser context.

  > Whether to emulate network being offline for the browser context.

- Playwright's request routing does not see requests that the service worker handles. Tests that intercept requests block the service worker.

  > browserContext.route() will not intercept requests intercepted by Service Worker.
  >
  > We recommend disabling Service Workers when using request interception by setting serviceWorkers to 'block'.

### [Service Workers | Playwright](https://playwright.dev/docs/service-workers)

Retrieved 2026-11-27.

- Requests for an updated service worker script can't be routed.

  > Requests for updated Service Worker main script code currently cannot be routed.

- Service worker tests run in Chromium only.

  > Service workers are only supported on Chromium-based browsers.

### [Network | Playwright](https://playwright.dev/docs/network)

Retrieved 2026-11-27.

- Tests that intercept requests block the service worker.

  > and it appears network events are missing, disable Service Workers by setting serviceWorkers to 'block'.

### [cypress-example-recipes/examples/server-communication__offline](https://github.com/cypress-io/cypress-example-recipes/tree/master/examples/server-communication__offline)

Retrieved 2026-11-27.

- Cypress's documented offline recipe fakes the browser's online status and fails requests.

  > Defining `onLine` as an own property on `window.navigator` shadows the getter inherited from `Navigator.prototype`, …
  >
  > Where an entire test is offline, the static `{ forceNetworkError: true }` response is enough.

- That recipe does not turn off the browser's real network.

  > Neither touches the browser's real network stack, so nothing here is specific to one browser engine.

### [Simulate offline mode · Issue #235 · cypress-io/cypress](https://github.com/cypress-io/cypress/issues/235)

Retrieved 2026-11-28.

- Cypress has no built-in offline switch. A built-in offline mode is still an open feature request.

  > Offline mode is specified in #34992, which has the proposed `cy.network({ offline })` API, implementation notes and acceptance criteria, and is tracked there.
  >
  > Until it lands, the Chrome DevTools Protocol workaround linked from https://docs.cypress.io/app/guides/network-requests (`Network.emulateNetworkConditions` through `Cypress.automation('remote:debugger:protocol')`) works on Cypress 16.3.0 in Chrome for Testing 153.

### [Does jsdom support video and audio elements? · Issue #2155 · jsdom/jsdom](https://github.com/jsdom/jsdom/issues/2155)

Retrieved 2026-11-27.

- jsdom has no real audio.

  > Nobody has implemented a video or audio player in jsdom yet.
