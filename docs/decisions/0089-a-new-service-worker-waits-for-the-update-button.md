# DR-0089: A New Service Worker Waits for the Update Button

**Status:** Accepted  
**Date:** 2026-12-05  
**Revised:** 2026-12-07

## Context and Problem Statement

A service worker keeps the web build for offline use, and each new version of the web build installs a new service worker. A routine can run in a tab that stays open all day, and a new service worker that takes over serves every open tab while each tab keeps the code that it loaded. When does a new service worker take over?

## Considered Options

- When the user presses the update button, which is disabled while any tab runs a routine
- When the user presses the update button at any time
- As soon as the new service worker installs
- When every tab is closed

## Decision Outcome

Chosen option: "When the user presses the update button, which is disabled while any tab runs a routine", because the user then chooses when the new version loads, and no running routine in any tab is interrupted or left with old code under a new service worker.

### Consequences

- Good, because the update button brings a tab that stays open all day to the new version without closing the tab.
- Good, because a cached service worker script does not delay an update. Chrome ignores caching headers when it checks for a new service worker script.
- Good, because when every tab closes before the user presses the update button, the browser activates the new service worker by its default rule, so the next tab opens the new version.
- Bad, because a tab left open keeps the old version until the user presses the update button.
- Bad, because while a routine runs in any tab, the update waits until no routine runs.

## Pros and Cons of the Options

### When the user presses the update button, which is disabled while any tab runs a routine

- Good, because an updated service worker waits while any tab uses the old service worker, until the user presses the update button.
- Good, because no tab gets the new service worker in the middle of a routine.
- Bad, because the user must press the update button to get each new version.
- Bad, because each tab must tell the other tabs when a routine starts and ends.

### When the user presses the update button at any time

- Good, because the user can update at any time.
- Bad, because a press in one tab activates the new service worker for every open tab, and only the pressed tab reloads. A routine in another tab keeps its old code while the new service worker answers its requests.

### As soon as the new service worker installs

- Good, because every open tab would get the new service worker without a press of a button.
- Bad, because the app's code could change in the middle of a running routine.
- Bad, because Chrome's Workbox documentation warns against it.

### When every tab is closed

- Good, because it is what the browser does by default.
- Bad, because a tab left open all day keeps the old version.

## Assumptions

None.

## Sources

### [The service worker lifecycle | web.dev](https://web.dev/articles/service-worker-lifecycle)

Retrieved 2026-11-28.

- By default, a new service worker waits until every tab is closed.

  > Once successfully installed, the updated worker will `wait` until the existing worker is controlling zero clients.

- Chrome ignores caching headers when it checks for a new service worker script.

  > Most browsers, including Chrome 68 and later, default to ignoring caching headers when checking for updates of the registered service worker script.

### [ServiceWorkerRegistration: updateViaCache property - MDN](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/updateViaCache)

Retrieved 2026-11-28.

- By default, the HTTP cache is not used for service worker script updates.

  > the HTTP cache is not consulted for updates to the service worker script …

### [The service worker lifecycle | Workbox](https://developer.chrome.com/docs/workbox/service-worker-lifecycle)

Retrieved 2026-11-28.

- Chrome's Workbox documentation warns against a new service worker taking over as soon as it installs.

  > You can speed up activation of updated service workers by calling `self.skipWaiting`, but this may be a bad idea.

### [Service Workers specification (W3C)](https://w3c.github.io/ServiceWorker/)

Retrieved 2026-12-06.

- When a new service worker activates, every tab that uses the registration gets the new service worker.

  > For each service worker client client who is using registration:
  >
  > Set client's active worker to registration's active worker.
