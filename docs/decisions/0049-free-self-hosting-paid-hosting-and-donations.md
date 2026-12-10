# DR-0049: Free Self-Hosting, Paid Hosting, and Donations

**Status:** Accepted  
**Date:** 2026-11-28

## Context

Run My Day is open source under the MIT license. It is offered in three ways:

- Local hosting: the server runs on the user's own computer, for that user only.
- Self-hosting: the user runs the server on a machine they control, at home or on a rented server, and reaches it from anywhere.
- Hosted: the project runs the server for its users.

The hosted version has running costs, such as the server and the database. Marketing has no budget.

Facts about earning money:

- Freemium apps convert a median 2.1% of trials to paid. Apps with a hard paywall convert 10.7%.
- Plausible sells hosting of its open-source analytics. It passed $1M in annual recurring revenue in 2022, with no advertising.
- Actual Budget, an open-source budgeting app, raised $57,187 in total through donations.

Facts about the app stores:

- Apple charges 15% on paid apps and in-app purchases for a developer with up to $1 million in proceeds a year.
- Google Play charges 15% on subscriptions.
- Apple requires in-app purchase to unlock features or functionality within an app, such as a subscription.
- Apple allows an app to give access to a subscription bought in the app on the developer's website, when the subscription is also sold through in-app purchase.
- Apple's guidelines do not address a free app that works with the user's own server and also sells a subscription to the developer's hosted server.

Facts about how users receive this model:

- Plausible, and Home Assistant with Nabu Casa, offer open source, free self-hosting, and paid hosting together.
- Immich has no paid hosting. It sells optional supporter licenses: $99.99 once per server, or $24.99 once per user, at launch in 2024.
- HashiCorp changed Terraform from an open-source license to the BSL in 2023, and the community forked it.
- Users criticize projects that withhold features from the self-hosted version to push people to pay.
- Immich promises no paywalled features and keeps its open-source license.

Example: a user who wants no server runs Run My Day on its hosted version for a small monthly fee. A user with a Mac mini at home self-hosts it for free and gets every feature.

## Decision

- Local hosting and self-hosting are free.
- The hosted version costs a small monthly fee, with a free trial.
- The Android and iOS apps are free in the App Store and Google Play, for every kind of hosting.
- The hosted subscription is sold only as an auto-renewing in-app purchase in the Android and iOS apps. The same account uses the subscription in the web app.
- Payments start at Release 1. The hosted version in Beta is free.
- A sponsor button accepts donations, such as through GitHub Sponsors.
- Every feature is available in local hosting and self-hosting. No feature is held back for the hosted version.
- Run My Day stays under the MIT license. The license is never changed to one that is not open source.
- The hosted version is sold as a convenience: it saves the work of running a server.
- These promises are stated publicly, in the README and on the hosted version's pricing page.

Example: a user who self-hosts on a home server installs the free Android app, enters the server's address, and gets every feature for free. A hosted user installs the same app, starts the free trial, and then subscribes in the app. The user's laptop browser then uses the same subscription.

## Alternatives Considered

Donations only, with a free hosted version, rejected:

- Hosting costs grow with each user, and donations are not tied to use.

A web payment processor, such as Stripe or a merchant of record, rejected:

- The project would register for and file sales tax and VAT, or pay a merchant of record about 5% per payment.
- Each store already handles the sale through its own billing.

Freemium hosted version with a free tier, rejected:

- Free users cost hosting money and pay nothing. Freemium apps convert a median 2.1% of trials to paid.

## Rationale

- Each hosted user pays for the server they use, so the hosted version does not run at a loss.
- Free local hosting and self-hosting keep the full product open to anyone.
- Written promises of feature parity and an open license earn goodwill. Breaking them causes backlash.

## Consequences

- The hosted version needs billing and a free trial.
- The monthly price is not decided.
- The server checks each store purchase with Apple's and Google's server APIs before it gives an account hosted access.
- A user who uses only the web app cannot subscribe until they install a phone app.
- Each store takes 15% of each payment.

## Assumptions

- Paid hosting and donations can bring revenue large enough to pay a salary. Not found in official sources as of 2026-11-28.
- Plausible's paid-hosting success with businesses also applies to a consumer app. Not found in official sources as of 2026-11-28.
- App Review accepts a free iOS app that works with the user's own server and sells only the hosted subscription. Not found in official sources as of 2026-12-01. App Review is asked before the iOS work in Beta.
- Apple's and Google's server APIs report each purchase and renewal to the server. Not checked in official sources as of 2026-12-01.
- Each store collects and pays the sales tax and VAT on its sales. Not checked in official sources as of 2026-12-01.

## Sources

### [State of Subscription Apps 2026: trends and benchmarks (RevenueCat blog)](https://www.revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026)

Retrieved 2026-11-28.

- Freemium apps convert a median 2.1% of trials to paid. Apps with a hard paywall convert 10.7%.

  > hard paywalls have a median Day-35 trial-to-paid conversion rate of 10.7%, compared to just 2.1% for freemium apps …

### [About Plausible Analytics](https://plausible.io/about)

Retrieved 2026-11-28.

- Plausible passed $1M in annual recurring revenue in 2022, with no advertising.

  > Plausible crossed $1 million in annual recurring revenue in 2022.
  >
  > We have never spent a cent on advertising, affiliates or paid endorsements.

### [Plausible self-hosted web analytics](https://plausible.io/self-hosted-web-analytics)

Retrieved 2026-11-28.

- Plausible offers free self-hosting alongside paid hosting.

  > Anyone can download our software, install it and run it independently.

- Plausible withholds some features from self-hosting.

  > are not available to help support the project's long-term sustainability.

### [Actual Budget (Open Collective)](https://opencollective.com/actual)

Retrieved 2026-11-28.

- Actual Budget raised $57,187 in total through donations.

  > $57,187.48

### [The Open Home (Home Assistant)](https://www.home-assistant.io/blog/2021/12/23/the-open-home/)

Retrieved 2026-11-28.

- Home Assistant treats its paid cloud as optional.

  > It is okay for a product to offer a cloud connection, but it should be extra and opt-in.

### [Nabu Casa](https://www.nabucasa.com/)

Retrieved 2026-11-28.

- Paid hosting funds the open-source project.

  > Your purchases alone fund our work.

### [Immich core team goes full-time](https://immich.app/blog/2024/immich-core-team-goes-fulltime)

Retrieved 2026-11-28.

- Immich promises no paywalled features and keeps its open-source license.

  > without limiting features for those who do not pay.
  >
  > Immich will continue to be licensed under AGPL without a CLA.

### [Immich licensing](https://immich.app/blog/2024/immich-licensing)

Retrieved 2026-12-01.

- Immich sold a server license for $99.99 and an individual license for $24.99, as one-time payments. The prices were read from a search summary, not word for word.

### [App Review Guidelines (Apple)](https://developer.apple.com/app-store/review/guidelines/)

Retrieved 2026-12-01.

- In-app purchase is required to unlock features or functionality, such as subscriptions.

  > If you want to unlock features or functionality within your app, (by way of example: subscriptions, ...), you must use in-app purchase.

- A subscription bought in the app can be used on the developer's website, when it is also sold through in-app purchase.

  > Apps that operate across multiple platforms may allow users to access content, subscriptions, or features they have acquired in your app on other platforms or your web site

  > provided those items are also available as in-app purchases within the app.

### [App Store Small Business Program (Apple)](https://developer.apple.com/app-store/small-business-program/)

Retrieved 2026-12-01.

- Apple charges 15% for a developer with up to $1 million in proceeds a year. Read from a search summary, not word for word.

### [Service fees (Google Play Console Help)](https://support.google.com/googleplay/android-developer/answer/112622)

Retrieved 2026-12-01.

- Google Play charges 15% on auto-renewing subscriptions. Read from a search summary, not word for word. The page states that the fee schedule is changing in some regions.

### [OpenTF forks Terraform code (The Register)](https://www.theregister.com/2023/08/28/opentf_forks_terraform_code/)

Retrieved 2026-11-28.

- The community forked Terraform after HashiCorp changed its license.

  > Since no reversal has been done, and no intent to do one has been communicated, …

### [A critical response to Mattermost's recent changes (Mattermost forum)](https://forum.mattermost.com/t/a-critical-response-to-mattermost-s-recent-changes/25407)

Retrieved 2026-11-28.

- Users criticize projects that withhold features to push people to pay.

  > removing features from Teams edition to incentivise people to go onto Enterprise edition …
