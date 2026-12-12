# DR-0101: temporal-polyfill for Dates and Time Zones

**Status:** Accepted  
**Date:** 2026-12-11

## Context and Problem Statement

The shared core package decides which date counts as today from the "day starts at" setting and the time zone, on the phone, on the web, and on the server. Node 24, Hermes, and Safari do not have Temporal yet, and repeats already use rrule-temporal, which is built on Temporal. Which date and time zone API does the core package use?

## Considered Options

- temporal-polyfill, imported as a module
- @js-temporal/polyfill
- date-fns with @date-fns/tz
- Native Temporal only

## Decision Outcome

Chosen option: "temporal-polyfill, imported as a module", because it is small and spec compliant, it is the polyfill that rrule-temporal bundles, and it keeps one date model for day rules and repeats.

### Consequences

- Good, because the module uses native Temporal where it exists, so no global object is changed.
- Good, because day rules and repeats use the same Temporal types.
- Bad, because Hermes does not convert time zone aliases, so every time zone that reaches the core package must be a primary identifier.
- Bad, because temporal-polyfill is a dependency until Hermes, Safari, and the supported Node version have Temporal.

## Pros and Cons of the Options

### temporal-polyfill, imported as a module

- Good, because it is 19.1 kB, minified and compressed.
- Good, because it follows the Temporal specification with two intentional differences.
- Bad, because it is maintained by one project, FullCalendar.

### @js-temporal/polyfill

- Good, because it never installs a global object.
- Bad, because it is 52.1 kB, minified and compressed.
- Bad, because its README still describes it as under construction.

### date-fns with @date-fns/tz

- Good, because it is widely used.
- Bad, because the core package would have two date models, one for day rules and one for repeats.

### Native Temporal only

- Good, because it adds no dependency.
- Bad, because Node 24, Hermes, and stable Safari do not have Temporal.

## Assumptions

- Node 24, Hermes, and stable Safari do not have Temporal. Not found in official sources as of 2026-12-11.

## Sources

### [temporal-polyfill README](https://github.com/fullcalendar/temporal-polyfill)

Retrieved 2026-12-11.

- temporal-polyfill is small and follows the specification.

  > Only 19.1 kB and spec compliant

  > Compliance with the latest version of the Temporal spec is near-perfect with just 2 intentional deviations.

- The module import uses native Temporal where it exists and changes no global object.

  > Local side-effect-free import (ponyfill). Uses native if available

- On Hermes, aliases are not converted, so primary identifiers must be used.

  > Use primary identifiers consistently to avoid this.

- @js-temporal/polyfill is larger.

  > 52.1 kB (+173%, +126%)

### [js-temporal/temporal-polyfill](https://github.com/js-temporal/temporal-polyfill)

Retrieved 2026-12-11.

- Its README describes it as unfinished.

  > Polyfill for Temporal (under construction)

- It does not install a global object.

  > Note that this polyfill currently does not install a global `Temporal` object like a real implementation will.

### [Node.js 26 ships with Temporal API enabled by default | Help Net Security](https://www.helpnetsecurity.com/2026/05/07/node-js-26-released/)

Retrieved 2026-12-11.

- Node 26 has Temporal turned on by default.

  > Node.js 26 ships with Temporal API enabled by default
