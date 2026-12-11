# DR-0042: ESLint with typescript-eslint and ESLint Boundaries

**Status:** Accepted  
**Date:** 2026-11-28
**Revised:** 2026-12-11

## Context

The code is TypeScript in strict mode.

Only the core package may import XState, and only client hooks may import the XState React bindings. A static boundary check must reject any other import of either.

typescript-eslint runs type-aware rules. These rules use the TypeScript type checker to find bugs that plain syntax rules miss.

ESLint Boundaries sorts files into element types, such as "core" and "app". It rejects imports that break a policy. A policy can also match an external package, such as XState.

ESLint has a built-in rule that rejects imports of named packages, such as XState. An ESLint config can apply a rule only to matching files.

Latest npm versions:

- ESLint 10.16.0
- typescript-eslint 8.74.0
- eslint-plugin-boundaries 7.4.5, updated 2026-11-25

Other linters:

- Oxlint is 50 to 100 times faster than ESLint, by its own benchmarks.
- Oxlint has type-aware linting, and ESLint Boundaries lists Oxlint as supported.
- Biome v2 has some type-aware rules.

Example: a display component in the Expo app imports XState. ESLint Boundaries reports an error in the editor and in CI.

## Decision

- The linter is ESLint 10 with typescript-eslint 8 and ESLint Boundaries 7.
- The type-aware lint runs on the staged files before each commit (DR-0045).
- The full type-aware lint runs on each pull request.
- ESLint Boundaries enforces every import rule: XState only in the core package, the XState React bindings only in client hooks, and the server layers (controller, service, repository, domain).

Example: a server file imports XState. ESLint Boundaries reports an error in the lint that runs before the commit and again in CI.

## Alternatives Considered

Oxlint, rejected:

- Support for ESLint plugins written in JavaScript is in alpha. An alpha feature can change or break.

Biome, rejected:

- The Biome linter page shows no rule that restricts imports by folder.
- The XState boundary check would need another tool.

ESLint's built-in import restriction rule for the boundary check, rejected:

- The rule takes a list of forbidden import paths for each group of files.
- Many layers need helper code that builds these lists.

dependency-cruiser for the boundary check, rejected:

- It checks import rules from the command line.
- Its page shows no editor feedback, unlike an ESLint rule.

## Rationale

- typescript-eslint documents type-aware rules.
- ESLint Boundaries documents import policies by element type and by external package.
- All three packages are actively released.

## Consequences

- Type-aware linting is slower, because TypeScript builds the whole project first. Each commit waits for it on the staged files only.

## Assumptions

- Type-aware linting of the staged files is fast enough in a pre-commit hook for this repository. Not found in official sources as of 2026-11-28.

## Sources

### [npm registry: eslint, typescript-eslint, eslint-plugin-boundaries](https://www.npmjs.com/package/eslint)

Retrieved 2026-11-27.

- ESLint's latest version is 10.16.0.

  > version = '10.16.0'

- typescript-eslint's latest version is 8.74.0.

  > version = '8.74.0'

- eslint-plugin-boundaries' latest version is 7.4.5, updated 2026-11-25.

  > version = '7.4.5'
  >
  > time.modified = '2026-11-25T14:13:25.856Z'

### [Linting with Type Information | typescript-eslint](https://typescript-eslint.io/getting-started/typed-linting/)

Retrieved 2026-11-27.

- Type-aware rules use the TypeScript type checker.

  > Some typescript-eslint rules utilize TypeScript's type checking APIs to provide much deeper insights into your code.

### [JS Boundaries](https://www.jsboundaries.dev/)

Retrieved 2026-11-27.

- ESLint Boundaries reports an error when an import crosses a boundary.

  > Classify your files, write policies for who may depend on whom, and get an ESLint error the moment a boundary is crossed.

- It supports ESLint 9, Oxlint, TypeScript, and monorepos.

  > ESLint 9, Oxlint, TypeScript, monorepos

- A policy can match external packages.

  > Where the dependency resolves: local, external, core.

### [Linter | Oxc](https://oxc.rs/docs/guide/usage/linter.html)

Retrieved 2026-11-27.

- Oxlint claims to be much faster than ESLint.

  > show Oxlint is 50 to 100 times faster than ESLint.

- Oxlint has type-aware linting.

  > Oxlint supports two backends for type-aware linting.

- Oxlint's ESLint-compatible JavaScript plugins are listed as an alpha feature.

  > Custom JS plugins compatible with the ESLint plugin ecosystem.

### [Linter | Biome](https://biomejs.dev/linter/)

Retrieved 2026-11-27.

- Biome v2 has type-aware rules.

  > Since Biome v2, the toolchain is now able to use TypeScript to infer types and provide more powerful rules.

### [no-restricted-imports | ESLint](https://eslint.org/docs/latest/rules/no-restricted-imports)

Retrieved 2026-11-27.

- ESLint has a built-in rule that rejects named modules.

  > Disallow specified modules when loaded by `import`

- The rule takes a list of forbidden import paths.

  > This is an object option whose value is an array containing the names of the modules you want to restrict.

### [Configuration Files | ESLint](https://eslint.org/docs/latest/use/configure/configuration-files)

Retrieved 2026-11-28.

- An ESLint config can apply a rule only to matching files.

  > Here, only the JavaScript files in the `src` directory have the `semi` rule applied.

### [dependency-cruiser | GitHub](https://github.com/sverweij/dependency-cruiser)

Retrieved 2026-11-27.

- dependency-cruiser checks rules from the command line.

  > This will validate against your rules and shows any violations in an eslint-like format.
