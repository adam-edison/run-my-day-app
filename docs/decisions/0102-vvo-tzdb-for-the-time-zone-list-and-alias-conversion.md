# DR-0102: @vvo/tzdb for the Time Zone List and Alias Conversion

**Status:** Accepted  
**Date:** 2026-12-11

## Context and Problem Statement

The settings screen offers a list of time zones, and the time zone starts as the device's time zone. DR-0023 stores only primary identifiers, because Hermes does not convert aliases, but Node and Chromium report CLDR names such as "Asia/Calcutta" in place of "Asia/Kolkata". Where do the time zone list and the conversion from an alias to a primary identifier come from?

## Considered Options

- @vvo/tzdb
- A list generated from the IANA time zone database files
- Intl.supportedValuesOf

## Decision Outcome

Chosen option: "@vvo/tzdb", because it is rebuilt from the latest IANA release every day and lists every current and deprecated name with the entry it belongs to.

### Consequences

- Good, because an alias from a device, such as "Asia/Calcutta", converts to the primary identifier of its entry, "Asia/Kolkata".
- Good, because each entry has a generic name, a country, and main cities for the picker.
- Bad, because an entry joins the zones of one country that showed the same time for the past year, so a device in "America/Boise" is stored as "America/Denver".
- Bad, because a new IANA release reaches the app only with a new @vvo/tzdb version.

## Pros and Cons of the Options

### @vvo/tzdb

- Good, because every entry's name is a primary identifier as ECMA-402 defines it.
- Good, because the picker list is 17 kB, minified and compressed.
- Bad, because it is maintained by one person.

### A list generated from the IANA time zone database files

- Good, because it follows IANA exactly, with each Link mapped to its own target.
- Bad, because the project would write and run its own generator for each IANA release.
- Bad, because the picker would need its own names and cities.

### Intl.supportedValuesOf

- Good, because it adds no dependency.
- Bad, because Node and Chromium return CLDR names, such as "Asia/Calcutta", which are not primary identifiers.

## Assumptions

- Every entry name in @vvo/tzdb is a Zone in the IANA files or a name in the IANA zone.tab file. Not found in official sources as of 2026-12-11.

## Sources

### [vvo/tzdb README](https://github.com/vvo/tzdb)

Retrieved 2026-12-11.

- It is rebuilt from the latest IANA release every day.

  > Every day, a GitHub workflow compiles the latest IANA tz database

- It lists every current and deprecated name.

  > Every current and deprecated IANA name, so saved values always find their entry.

- An entry joins zones of one country with the same recent clock.

  > Zones share an entry when they are in the same country and their clocks showed the same time for the past year.

- The picker list is 17 kB.

  > 17 kB

### [ECMA-402, Use of the IANA Time Zone Database](https://tc39.es/ecma402/#sec-use-of-iana-time-zone-database)

Retrieved 2026-12-11.

- A name in zone.tab is a primary identifier, even when IANA builds it as a Link.

  > Any Link name that is present in the "TZ" column of file `zone.tab` must be a primary time zone identifier.

### [Chromium reports Asia/Calcutta, vvo/tzdb issue 44](https://github.com/vvo/tzdb/issues/44)

Retrieved 2026-12-11.

- Chromium reports the old name.

  > I live in a time zone which has a deprecated name, `Asia/Calcutta`, the newer one being `Asia/Kolkata`.
