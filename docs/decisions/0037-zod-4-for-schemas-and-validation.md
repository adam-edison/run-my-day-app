# DR-0037: Zod 4 for Schemas and Validation

**Status:** Accepted  
**Date:** 2026-11-28

## Context

The stack lists Zod 4 for runtime validation and JSON Schema generation. oRPC validates requests and responses with these schemas.

Zod facts:

- Zod 4 is stable.
- Zod 4 is faster and slimmer than Zod 3.
- Zod 4 converts schemas to JSON Schema itself.
- The regular Zod API is hard to tree-shake. Tree shaking removes unused code from a bundle.
- Zod Mini has the same features as Zod, with a tree-shakable API.

Example: the server validates a sync upload that ticks off a routine step with a Zod schema. The same schema produces the JSON Schema for the OpenAPI document.

## Decision

- The app uses Zod 4 for schemas and validation.
- When client bundle size matters, the clients use Zod Mini.
- The Zod schemas for table shapes are generated from the Drizzle tables with `createSelectSchema` and `createInsertSchema` from `drizzle-zod`.
- Rules that a table does not define, such as a title's maximum length, are added to the generated schema.
- At the move to Drizzle 1.0 (DR-0038), the import changes from `drizzle-zod` to `drizzle-orm/zod`.

Example: the tasks table defines its columns once in Drizzle. `createInsertSchema` builds the Zod schema that checks a new task, and the 200-character title limit is added to it.

Example: the server checks a sync upload that ticks off a routine step with a Zod 4 schema. The web build uses Zod Mini when its bundle size matters.

## Alternatives Considered

Valibot, rejected:

- Valibot's bundle for a login form is 3 to 5 times smaller than Zod Mini's.
- Bundle size matters only for the web build.
- Valibot had 33,017,032 npm downloads in the week of 21 to 27 November 2026. Zod had 438,523,831.

ArkType, rejected:

- ArkType's site states that ArkType validates 20 times faster than Zod 4.
- ArkType had 2,979,995 npm downloads in the week of 21 to 27 November 2026.
- No security advisories are listed for ArkType on Snyk or GitHub.

## Rationale

- Zod 4 is stable.
- Zod is the most downloaded of the three, by more than 13 times.
- Zod 4 converts schemas to JSON Schema without another library.
- Zod Mini covers the case where client bundle size matters.
- The latest Zod version has no known vulnerabilities on Snyk.

## Consequences

- The full Zod API does not tree-shake well.
- Zod has had two security advisories. A high-severity memory exhaustion bug was fixed in 4.6.6.
- `drizzle-zod` 0.8.3 declares support for Zod 4 and for Drizzle 0.36 and later. It was not tested with Drizzle 0.45.

## Assumptions

None.

## Sources

### [npm downloads API](https://api.npmjs.org/downloads/point/last-week/zod,valibot,arktype)

Retrieved 2026-11-28.

- Weekly downloads for 21 to 27 November 2026.

  > "zod":{"downloads":438523831}
  >
  > "valibot":{"downloads":33017032}
  >
  > "arktype":{"downloads":2979995}

### [zod | Snyk](https://security.snyk.io/package/npm/zod)

Retrieved 2026-11-28.

- The latest Zod version has no known vulnerabilities.

  > There are 1 total vulnerabilities, but none affect the latest version (4.6.7).

### [GHSA-mrhx-c7xc-m3w5 | GitHub Advisory Database](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)

Retrieved 2026-11-28.

- A high-severity memory bug affected Zod before 4.6.6.

  > Zod can exhaust memory while validating oversized constrained collections …

### [arktype | Snyk](https://security.snyk.io/package/npm/arktype)

Retrieved 2026-11-28.

- Snyk lists no direct vulnerabilities for ArkType.

  > No direct vulnerabilities have been found for this package in Snyk's vulnerability database.

### [Comparison with Zod and others | Valibot](https://valibot.dev/guides/comparison/)

Retrieved 2026-11-28.

- Valibot's bundle for a login form is 3 to 5 times smaller than Zod Mini's.

  > Zod Mini requires approximately 6.88 kB with esbuild and 3.94 kB with Rolldown, still about 3 to 5x larger than Valibot's 1.37 kB …

### [ArkType](https://arktype.io/)

Retrieved 2026-11-28.

- ArkType's site states that ArkType validates 20 times faster than Zod 4.

  > 20x faster than Zod 4 and 2,000x faster than Yup at runtime …

### [Release notes | Zod](https://zod.dev/v4)

Retrieved 2026-11-27.

- Zod 4 is stable.

  > Zod 4 is now stable! It's faster, slimmer, more `tsc`-efficient, and implements some long-requested features.

- Zod 4 converts schemas to JSON Schema itself.

  > Zod 4 introduces first-party JSON Schema conversion via `z.toJSONSchema()`.

- The regular Zod API is hard to tree-shake.

  > Zod's method-heavy API is fundamentally difficult to tree-shake.

- Zod Mini has the same features with a tree-shakable API.

  > It's a Zod variant with a functional, tree-shakable API that corresponds one-to-one with `zod`.

### [drizzle-zod latest | npm registry](https://registry.npmjs.org/drizzle-zod/latest)

Retrieved 2026-11-30.

- drizzle-zod 0.8.3 supports Zod 4 and Drizzle 0.36 and later.

  > "peerDependencies":{"zod":"^3.25.0 || ^4.0.0","drizzle-orm":">=0.36.0"}

### [Drizzle ORM - zod](https://orm.drizzle.team/docs/zod)

Retrieved 2026-11-30.

- Drizzle 1.0 provides the same functions from `drizzle-orm/zod`.

  > import { createSelectSchema } from 'drizzle-orm/zod';

- The insert schema checks data written to the database.

  > Defines the shape of data to be inserted into the database - can be used to validate API requests.
