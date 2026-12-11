# DR-0023: rrule-temporal for Recurrence

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-11

## Context and Problem Statement

Run My Day computes the next due date of a recurring task with the repeat rules of the domain model. The shared core package computes it, and it must give the same answer on the phone, on the web, and on the server, while offline. What expands the repeat patterns?

## Considered Options

- rrule-temporal
- rrule (jkbrzt/rrule)
- Hand-written patterns on Temporal plain dates

## Decision Outcome

Chosen option: "rrule-temporal", because it is a maintained recurrence library that follows RFC 5545 and gives time zone aware results through Temporal.

### Consequences

- Good, because it expands calendar-style patterns, such as "the 2nd Tuesday" or "the last business day of each month."
- Good, because repeats are not imported from or exported to calendars as RRULE text, so the repeat format is not limited to what calendars can express.
- Bad, because the core package still adds the repeat options that RFC 5545 does not define: repeating by completion date, the "if missed" setting, and specific dates.
- Bad, because a task's repeat cannot be shown on an external calendar.
- Bad, because rrule-temporal is maintained by one person.
- Bad, because rrule-temporal bundles temporal-polyfill when native Temporal is missing, and on Hermes temporal-polyfill fails on some time zone aliases. The bugs are open, with no fix from the maintainers.
- Bad, because the user's time zone is therefore stored only as its primary identifier, as ECMA-402 defines it, in IANA's exact case, and the server converts any alias before the time zone reaches a device.
- Bad, because a time zone picker that offers an alias would break repeats on iOS.
- Bad, because device tests on iOS and Android must cover every supported time zone.

## Pros and Cons of the Options

### rrule-temporal

- Good, because it states full RFC 5545 compliance and is built on Temporal.
- Good, because it had a release in November 2026.

### rrule (jkbrzt/rrule)

- Good, because it supports the recurrence rules of the iCalendar RFC, and it reads and writes rules in natural language.
- Bad, because it has had no release since November 2023.
- Bad, because it works with JavaScript `Date` objects that must be read as "UTC dates meant as local time," which makes time zone handling easy to get wrong.

### Hand-written patterns on Temporal plain dates

- Good, because no recurrence library would be added.
- Bad, because calendar-style patterns, such as "the last Friday of each month," would be written and tested by hand.

## Assumptions

- temporal-polyfill works on Hermes when it receives only canonical identifiers. The device tests check this. Not found in official sources as of 2026-11-28.
- "Asia/Kolkata" failed in the bug report, although IANA treats it as canonical. Apple's list may have "Asia/Calcutta" as the primary name. The device tests check this. Not found in official sources as of 2026-11-28.

## Sources

### [Zone identifiers fail on React Native's Hermes | fullcalendar/temporal-polyfill issue 133](https://github.com/fullcalendar/temporal-polyfill/issues/133)

Retrieved 2026-11-28.

- On Hermes, temporal-polyfill throws for some time zone identifiers, and a zone never equals its alias.

  > On React Native's Hermes engine, some zone identifiers throw and a zone never equals its alias. On Node 22 with the same version neither happens.

- In one test in the bug report, the identifiers that behaved this way were IANA links.

  > The same happens for 21 of 439 identifiers tried, all IANA links …

- In the same test, those identifiers were accepted in their exact case.

  > In their exact case all 21 are accepted.

### [Intl.DateTimeFormat on iOS matches some timeZone identifiers case-sensitively, and does not canonicalize links | Hermes issue 2323](https://github.com/meta/hermes/issues/2323)

Retrieved 2026-11-28.

- Hermes on iOS treats an alias and its canonical name as different zones.

  > Intl.DateTimeFormat on iOS matches some timeZone identifiers case-sensitively, and does not canonicalize links …

### [ECMA-402, Use of the IANA Time Zone Database](https://tc39.es/ecma402/#sec-use-of-iana-time-zone-database)

Retrieved 2026-12-11.

- A name in zone.tab is a primary identifier, even when IANA builds it as a Link.

  > Any Link name that is present in the "TZ" column of file `zone.tab` must be a primary time zone identifier.

### [jkbrzt/rrule on GitHub](https://github.com/jkbrzt/rrule)

Retrieved 2026-11-27. The recurrence rule and natural language quotes were retrieved 2026-12-06.

- rrule supports the recurrence rules of the iCalendar RFC.

  > rrule.js supports recurrence rules as defined in the iCalendar RFC, with a few important differences.

- rrule reads and writes rules in natural language.

  > On top of that, it supports parsing and serialization of recurrence rules from and to natural language.

- The README tells users to treat returned dates as local time.

  > THE BOTTOM LINE: Returned "UTC" dates are always meant to be interpreted as dates in your local timezone.

- The README tells users to pass only UTC dates.

  > make sure to only use JS `Date` objects that are represented in UTC …

### [rrule on npm (npm view output)](https://www.npmjs.com/package/rrule)

Retrieved 2026-11-27.

- The latest release is from November 2023.

  > time.modified = '2023-11-10T20:05:55.900Z' version = '2.8.1'

### [ggaabe/rrule-temporal on GitHub](https://github.com/ggaabe/rrule-temporal)

Retrieved 2026-11-27.

- It states full compliance and uses Temporal.

  > The first and only fully compliant Recurrence rule processing JS/TS library built on the Temporal API.

- It returns zoned date-times.

  > returns `Temporal.ZonedDateTime` instances for easy time‑zone aware scheduling.

### [rrule-temporal on npm (npm view output)](https://www.npmjs.com/package/rrule-temporal)

Retrieved 2026-11-27.

- It had a release in November 2026.

  > time.modified = '2026-11-18T19:01:25.436Z' version = '2.3.0'

### [RFC 5545, section 3.3.10 Recurrence Rule](https://www.rfc-editor.org/rfc/rfc5545#section-3.3.10)

Retrieved 2026-11-27.

- RFC 5545 defines a value type for recurrence rules.

  > This value type is used to identify properties that contain a recurrence rule specification.
