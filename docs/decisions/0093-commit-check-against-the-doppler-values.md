# DR-0093: A Commit Check Compares Staged Files with the Doppler Values

**Status:** Accepted  
**Date:** 2026-12-08

## Context and Problem Statement

The repository is public. Betterleaks and GitHub secret scanning look for known secret formats, so a secret in an unusual format could be committed. How is a value stored in Doppler kept out of the repository?

## Considered Options

- A check before each commit compares the staged files with the Doppler values
- The same comparison before each commit and on each pull request
- Betterleaks and GitHub secret scanning alone

## Decision Outcome

Chosen option: "A check before each commit compares the staged files with the Doppler values", because the check finds an exact copy of a value stored in Doppler, whatever its format, before the value leaves the machine.

### Consequences

- Good, because an exact copy of a value stored in Doppler is found whatever its format.
- Bad, because each commit needs a signed-in Doppler CLI.
- Bad, because a developer can skip the Git hook.
- Bad, because values that are not secret must be listed as safe.
- Bad, because numbers, values under 3 characters, safe-list values, and encoded or split copies are not found.

## Pros and Cons of the Options

### A check before each commit compares the staged files with the Doppler values

- Good, because a failing check stops the commit.
- Good, because the Doppler CLI can read its latest encrypted snapshot when Doppler cannot be reached.
- Bad, because the check can be bypassed.

### The same comparison before each commit and on each pull request

- Good, because a skipped Git hook would be caught.
- Bad, because the CI service would need to read the production secrets.
- Bad, because a pull request check runs after the push is public.

### Betterleaks and GitHub secret scanning alone

- Good, because commits need no Doppler access.
- Bad, because a secret in an unknown format is not found.

## Assumptions

- Betterleaks and GitHub secret scanning can miss a secret in an unusual format. Not found in official sources as of 2026-12-07.
- A comparison on pull requests would need the CI service to read the production secrets. Not found in official sources as of 2026-12-07.

## Sources

### [githooks](https://git-scm.com/docs/githooks)

Retrieved 2026-12-07.

- A failing pre-commit hook stops the commit.

  > Exiting with a non-zero status from this script causes the `git commit` command to abort before creating a commit.

- The hook can be bypassed.

  > can be bypassed with the `--no-verify` option

### [cli/pkg/cmd/secrets.go at master · DopplerHQ/cli](https://github.com/DopplerHQ/cli/blob/master/pkg/cmd/secrets.go)

Retrieved 2026-12-07.

- The Doppler CLI reads its snapshot when Doppler cannot be reached.

  > secrets will be read from this file if subsequent connections are unsuccessful.
