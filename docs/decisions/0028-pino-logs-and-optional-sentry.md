# DR-0028: Pino Logs and Optional Sentry

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-05

## Context and Problem Statement

Errors happen on the server, on phones, and in browsers, and some of them need the operator's action. A self-hoster's install must not send personal data to a third party without consent. How are errors reported?

## Considered Options

- Optional Sentry that sends nothing by default
- The project's Sentry by default for every install
- No Sentry

## Decision Outcome

Chosen option: "Optional Sentry that sends nothing by default", because a self-hoster's data then never leaves their server unless they set up their own Sentry account.

### Consequences

- Good, because the DSN, the Sentry project address that the SDK sends errors to, is safe to keep in a public repository, since it allows only sending new events.
- Good, because every Sentry plan includes one cron monitor, which watches the 5-minute backup calendar check. A missed check-in also shows that the whole server is down.
- Bad, because a self-hoster who sets no DSN has no error reports and relies on the server's Pino log only.
- Bad, because a self-hoster who wants error reports without a Sentry account would need self-hosted Sentry, which needs at least 16 GB of RAM with 16 GB of swap.

## Pros and Cons of the Options

### Optional Sentry that sends nothing by default

- Good, because the SDK sends no events when no DSN is set.
- Good, because the free Developer plan covers one user and 5,000 errors, which fits one developer.
- Good, because the free Developer plan includes alerts by email.
- Good, because Sentry's Expo SDK captures errors on phones and in browsers once the SDK is initialized.
- Good, because the Node SDK instruments Express and skips errors with 3xx and 4xx status codes.
- Good, because Advanced Data Scrubbing can redact more data on Sentry's servers before the data is saved.

### The project's Sentry by default for every install

- Bad, because the free plan's 5,000 errors would be shared by every installation.
- Bad, because error reports may contain personal data from people who never agreed to send it. OWASP lists personal data among the data to exclude from logs.

### No Sentry

- Bad, because errors on phones and in browsers never reach the server log.

## Assumptions

None.

## Sources

### [Sentry Pricing documentation](https://docs.sentry.io/pricing/)

Retrieved 2026-11-28.

- Every Sentry plan includes one cron monitor.

  > All Sentry plans include one cron monitor and one uptime monitor. Additional monitors can only be purchased with your PAYG budget.

### [Job Monitoring | Sentry Crons](https://docs.sentry.io/product/monitors-and-alerts/monitors/crons/job-monitoring/)

Retrieved 2026-11-28.

- Sentry Crons can alert when a scheduled job does not run.

  > **Missed check-in:** The job didn't execute in the predicted timeframe or frequency.

### [Sentry Pricing](https://sentry.io/pricing/)

Retrieved 2026-11-27.

- The free Developer plan includes one user.

  > 1 User

- The free Developer plan includes 5,000 errors.

  > 5k errors

- The free Developer plan includes alerts by email. Retrieved 2026-11-28.

  > Alerts and notifications via email

### [DSN Explainer | Sentry](https://docs.sentry.io/concepts/key-terms/dsn-explainer/)

Retrieved 2026-11-28.

- A DSN is safe to keep public. A DSN only allows sending new events and gives no read access.

  > DSNs are safe to keep public because they only allow submission of new events and related event data …

### [Express | Sentry for Node.js](https://docs.sentry.io/platforms/javascript/guides/express/)

Retrieved 2026-11-28.

- Express needs no separate Sentry SDK.

  > Express doesn't need its own Sentry SDK.

- The runtime SDK instruments Express.

  > the SDK instruments Express automatically …

- Errors with 3xx and 4xx status codes are skipped.

  > Errors with a 3xx or 4xx status code are skipped, since they're usually expected redirects or client errors.

### [Expo | Sentry for React Native](https://docs.sentry.io/platforms/react-native/manual-setup/expo/)

Retrieved 2026-11-27.

- Expo uses the React Native SDK.

  > The same `@sentry/react-native` SDK powers bare React Native and Expo apps.

- Error monitoring starts when the SDK is initialized.

  > **Error Monitoring** starts working as soon as you call `Sentry.init()`.

### [Configuration Options | Sentry for Node.js](https://docs.sentry.io/platforms/javascript/guides/node/configuration/options/)

Retrieved 2026-11-27.

- With no DSN, the SDK sends nothing.

  > If this is not set, the SDK will not send any events.

### [Scrubbing Sensitive Data | Sentry](https://docs.sentry.io/security-legal-pii/scrubbing/)

Retrieved 2026-11-27.

- Sentry can redact data on its servers before saving it.

  > Advanced Data Scrubbing as an alternative way to redact sensitive information just before it is saved in Sentry.

### [Self-Hosted Sentry](https://develop.sentry.dev/self-hosted/)

Retrieved 2026-11-27.

- Self-hosted Sentry recommends 32 GB of RAM, and needs at least 16 GB with swap.

  > We recommend using 32 GB RAM, but it works with 16 GB RAM + 16 GB swap as well.

### [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

Retrieved 2026-12-05.

- OWASP lists personal data among the data to exclude from logs.

  > Sensitive personal data and some forms of personally identifiable information (PII) e.g. health, government identifiers, …
