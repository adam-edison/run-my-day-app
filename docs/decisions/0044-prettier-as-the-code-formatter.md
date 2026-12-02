# DR-0044: Prettier as the Code Formatter

**Status:** Accepted  
**Date:** 2026-11-28

## Context

Prettier's main purpose is to end debates over code style. Its latest version is 3.10.1.

The repository has Markdown docs and YAML GitHub Actions workflows.

The linter is ESLint. With ESLint as the linter, Biome would be used only as a formatter.

Biome's formatter follows the same approach as Prettier.

Prettier formats Markdown and YAML. Biome's home page reports Biome as about 35 times faster than Prettier on one benchmark.

Example: one Prettier run formats both a decision record and a TypeScript file in the core package.

## Decision

- The code formatter is Prettier 3.
- eslint-config-prettier turns off ESLint rules that conflict with Prettier.

Example: Prettier formats a TypeScript file in the core package. eslint-config-prettier keeps ESLint from reporting rules that conflict with that formatting.

## Alternatives Considered

Biome formatter, rejected:

- With ESLint as the linter, Biome would add only formatting. Prettier does that.
- Biome follows the same approach as Prettier. A switch would bring no new formatting style.
- The package that turns off conflicting ESLint rules for Biome, eslint-config-biome, is a community package. It bundles eslint-config-prettier.
- Biome's speed matters little, because the type-aware lint runs only on staged files before each commit. The full lint runs before each push and in CI.

## Rationale

- Prettier formats TypeScript, Markdown, and YAML.
- eslint-config-prettier is the standard way to run Prettier with ESLint.

## Consequences

None.

## Assumptions

None.

## Sources

### [Why Prettier? | Prettier](https://prettier.io/docs/why-prettier)

Retrieved 2026-11-27.

- Prettier's main purpose is to end style debates.

  > By far the biggest reason for adopting Prettier is to stop all the on-going debates over styles.

### [npm registry: prettier, @biomejs/biome](https://www.npmjs.com/package/prettier)

Retrieved 2026-11-27.

- Prettier's latest version is 3.10.1.

  > version = '3.10.1'

### [Formatter | Biome](https://biomejs.dev/formatter/)

Retrieved 2026-11-27.

- Biome's formatter follows Prettier's approach.

  > It follows a similar philosophy to Prettier …

### [What is Prettier? | Prettier](https://prettier.io/docs/)

Retrieved 2026-11-28.

- Prettier formats Markdown and YAML.

  > Prettier is an opinionated code formatter with support for: …
  >
  > Markdown, including GFM and MDX v1
  >
  > YAML

### [Biome](https://biomejs.dev/)

Retrieved 2026-11-28.

- Biome reports about 35 times the speed of Prettier on one benchmark.

  > ~35x
  >
  > Faster than Prettier when formatting 171,127 lines of code in 2,104 files with an Intel Core i7 1270P.

### [eslint-config-biome README](https://app.unpkg.com/eslint-config-biome@1.9.4/files/README.md)

Retrieved 2026-11-28.

- eslint-config-biome turns off ESLint rules that Biome covers.

  > Disables ESLint rules that have an equivalent and recommended Biome rule
