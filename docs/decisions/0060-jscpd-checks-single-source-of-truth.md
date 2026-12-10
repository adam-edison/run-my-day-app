# DR-0060: jscpd Checks Single Source of Truth

**Status:** Accepted  
**Date:** 2026-11-30  
**Revised:** 2026-12-09

## Context

The single source of truth principle states that each piece of information is defined once and that near-copies are not allowed. Code, documentation, and specs are all in the repository, as TypeScript, Markdown, YAML, and JSON.

A test is clearer when its body states its own steps and values. Repeated setup in tests invites shared helpers that hide what a test does. Google's testing guidance tolerates some duplication in tests when it makes a test clearer.

Duplication tools:

- jscpd is a copy/paste detector for source code. It recognizes 224 formats, including TypeScript, TSX, Markdown, YAML, JSON, SQL, and CSS. It runs as a local command-line tool. It exits with an error when duplication goes over its threshold. By default, a clone is at least 50 tokens and 5 lines.
- SonarQube Community Build is free and self-managed. It runs as a server and needs 4 GB of RAM to start.
- SonarQube Cloud is free for public, open-source repositories. It is an outside service.
- PMD CPD runs as a local command-line tool and covers TypeScript. It does not read Markdown.

Example: the rule "a title has at most 200 characters" is copied from the task schema into the routine schema. Later the task limit changes to 300, and the routine limit stays at 200.

## Decision

- jscpd runs as a required check in the pull request workflow (DR-0030).
- jscpd scans code, documentation, and specs, except test files. Helpers, fixtures, and fakes that tests use are still scanned.
- The threshold is 0, so any clone fails the check. A clone is at least 50 tokens and 5 lines, as jscpd's defaults set.
- A file or a block that must repeat, such as generated code, gets an ignore entry and is not checked. Each ignore entry is reviewed in its pull request.

Example: a pull request copies a 12-line validation block from the task service into the routine service. The jscpd check fails and shows both places. The block moves into the core package, and both services import it.

## Alternatives Considered

SonarQube Community Build, rejected:

- A 4 GB server would run only for this check.

SonarQube Cloud, rejected:

- An outside service and dashboard would be added for one check.

PMD CPD, rejected:

- It does not read Markdown, and it needs Java.

Code review only, rejected:

- A reviewer can miss a copied block in a large pull request.

Scanning test files, rejected:

- A repeated setup in tests then fails the check, which pushes authors to hide steps in shared helpers.

## Rationale

- One local tool covers code, documentation, and specs.
- A threshold of 0 matches the principle that near-copies are not allowed.
- The check runs in the existing CI, with no outside service.
- A test shows its own steps and values. A helper is shared code, so it stays checked.

## Consequences

- jscpd finds copied text, not the same rule written in different words.
- Some repeated text, such as Markdown tables, may need ignore entries.
- The minimum clone size may be tuned at implementation.

## Assumptions

- A check that fails on repeated setup in tests pushes authors to move the steps into shared helpers. No official source confirms this.

## Sources

### [kucherenko/jscpd | GitHub](https://github.com/kucherenko/jscpd)

Retrieved 2026-11-30.

- jscpd detects copied code.

  > Copy/paste detector for source code.

### [jscpd/FORMATS.md | GitHub](https://github.com/kucherenko/jscpd/blob/master/FORMATS.md)

Retrieved 2026-11-30.

- jscpd reads 224 formats.

  > jscpd recognizes 224 formats.

### [jscpd/docs/rust.md | GitHub](https://github.com/kucherenko/jscpd/blob/master/docs/rust.md)

Retrieved 2026-11-30.

- jscpd fails when duplication goes over the threshold.

  > Exit 1 if duplication percentage exceeds `--threshold`

### [Server host requirements | SonarQube Community Build](https://docs.sonarsource.com/sonarqube-community-build/server-installation/server-host-requirements.md)

Retrieved 2026-11-30.

- SonarQube Community Build needs 4 GB of RAM.

  > 4 GB of RAM to start SonarQube Community Build

### [Finding duplicated code with CPD | PMD](https://pmd.github.io/pmd/pmd_userdocs_cpd.html)

Retrieved 2026-11-30.

- PMD CPD runs from the command line.

  > It can be used via command-line

### [Unit Testing | Software Engineering at Google, chapter 12](https://abseil.io/resources/swe-book/html/ch12.html)

Retrieved 2026-12-09.

- Duplication in tests is acceptable when it makes a test clearer.

  > A little bit of duplication is OK in tests so long as that duplication makes the test simpler and clearer.

- DAMP, the practice of descriptive and meaningful tests, complements DRY and does not replace it.

  > DAMP is not a replacement for DRY; it is complementary to it.
