# DR-0008: Chromium-Based Desktop Browsers Only

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05

## Context and Problem Statement

Run My Day runs as an app on Android and iOS, and as a web app on desktop. The web app depends on a service worker for offline use, and Playwright, the tool for web boundary tests, supports service workers only in Chromium-based browsers. Which browsers does the web app support?

## Considered Options

- Chromium-based desktop browsers
- Every major desktop browser
- Phone browsers as well

## Decision Outcome

Chosen option: "Chromium-based desktop browsers", because every supported browser is then built on Chromium, the browser engine that the automated offline tests run in.

### Consequences

- Good, because one browser engine is tested on desktop, so the test matrix is smaller.
- Good, because the four supported browsers, Google Chrome, Microsoft Edge, Opera, and Brave, have the largest desktop market share among Chromium-based browsers. Other Chromium-based browsers are not supported.
- Bad, because users of Safari and Firefox on desktop must use a Chromium-based browser.
- Bad, because Run My Day may still open in an unsupported browser, but offline use there is not tested.

## Pros and Cons of the Options

### Chromium-based desktop browsers

- Good, because Chrome and Edge alone had most of the worldwide desktop browser share in October 2026.

### Every major desktop browser

- Good, because users of Safari and Firefox on desktop could use the web app.
- Bad, because service worker and offline behavior could be tested automatically only in Chromium.

### Phone browsers as well

- Bad, because the Android and iOS apps already cover phones.

## Assumptions

None.

## Sources

### [Service Workers | Playwright](https://playwright.dev/docs/service-workers)

Retrieved 2026-11-27.

- Playwright supports service workers only in Chromium-based browsers.

  > Service workers are only supported on Chromium-based browsers.

### [Chromium Projects](https://www.chromium.org/chromium-projects/)

Retrieved 2026-11-27.

- Google Chrome is a Chromium-based browser.

  > The Chromium projects include Chromium and ChromiumOS, the open-source projects behind the Google Chrome browser and Google ChromeOS, respectively.

### [Microsoft Edge Developer](https://developer.microsoft.com/en-us/microsoft-edge/)

Retrieved 2026-11-27.

- Microsoft Edge is a Chromium-based browser.

  > Microsoft Edge is built on Chromium and provides the best-in-class extension and web compatibility.

### [About Brave | Brave](https://brave.com/about/)

Retrieved 2026-11-27.

- Brave is a Chromium-based desktop browser.

  > The Brave browser for Android and desktop is a Chromium fork that removes privacy-harmful features and disables or proxies connections to Google when possible; for iOS it’s built on Apple’s WebKit.

### [Opera joins Supporters of Chromium-Based Browsers to help boost the open-source ecosystem - Blog | Opera News](https://blogs.opera.com/news/2025/01/opera-joins-supporters-of-chromium-based-browsers-open-source-ecosystem/)

Retrieved 2026-11-27.

- Opera is a Chromium-based browser.

  > Opera has been based on Chromium since 2013 and we have benefited from the ecosystem as well as actively contributed to it throughout that time.

### [Desktop Browser Market Share Worldwide | Statcounter Global Stats](https://gs.statcounter.com/browser-market-share/desktop/worldwide)

Retrieved 2026-11-27.

- Worldwide desktop browser shares for October 2026 are Chrome 66.98%, Edge 13.24%, Opera 2.65%, and Brave 1.01%.

  > Desktop Browser Market Share Worldwide - October 2026
  >
  > Chrome: 66.98%
  >
  > Edge: 13.24%
  >
  > Safari: 7.83%
  >
  > Firefox: 5.72%
  >
  > Opera: 2.65%
  >
  > Brave: 1.01%
