# DR-0079: Doppler for Development Secrets

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Work sometimes happens without a network connection. Where do the secret values come from in development?

## Considered Options

- Doppler passes the secrets to the app when the app starts
- Secret files copied or linked into each worktree

## Decision Outcome

Chosen option: "Doppler passes the secrets to the app when the app starts", because no file with secret values then exists in any worktree.

### Consequences

- Good, because the Doppler CLI reads its latest encrypted snapshot when Doppler cannot be reached, so work continues offline.
- Good, because secret values are stored on the developer machine only in Doppler's encrypted snapshot.
- Good, because one Doppler setup at the repository root covers every worktree inside the repository folder.
- Bad, because worktrees must be created inside the repository folder to use the one Doppler setup.
- Bad, because by default the snapshot can be decrypted only with the Doppler token that created it.
- Bad, because the first start on a new machine needs a network connection to Doppler.

## Pros and Cons of the Options

### Doppler passes the secrets to the app when the app starts

- Good, because Doppler passes secrets to the app as environment variables.

### Secret files copied or linked into each worktree

- Bad, because secret values would be stored on disk.
- Bad, because each new worktree would need a setup step.

## Assumptions

None.

## Sources

### [CLI Guide](https://docs.doppler.com/docs/cli)

Retrieved 2026-11-27.

- Doppler passes secrets to the app as environment variables.

  > You can fetch the latest versions of your secrets for your project and selected config using the run command, which injects them as environment variables into the running process from your command or script.

- One Doppler setup at the repository root covers every folder inside it.

  > You can perform an operation that assigns a specific directory (and its subdirectories) to a particular config.

### [Secret Fallback Files](https://docs.doppler.com/docs/automatic-fallbacks)

Retrieved 2026-11-27.

- The Doppler CLI saves an encrypted snapshot of the secrets.

  > When using the `doppler run` command, the CLI automatically creates a fallback file containing an encrypted snapshot of the current secrets in JSON format to Doppler's system configuration directory.

- By default, the snapshot can be decrypted only with the Doppler token that created it.

  > By default, a secret fallback file can only be decrypted when using the same Doppler token that was used when it was generated.

- The snapshot works offline with no time limit.

  > No, the fallback file can be used indefinitely.

### [cli/pkg/cmd/run.go at master · DopplerHQ/cli](https://github.com/DopplerHQ/cli/blob/master/pkg/cmd/run.go)

Retrieved 2026-11-27.

- When Doppler cannot be reached, the Doppler CLI reads its latest encrypted snapshot.

  > encrypted secrets are written to this file after each successful fetch. secrets will be read from this file if subsequent connections are unsuccessful.

- The first start on a new machine needs a network connection to Doppler.

  > encrypted secrets are written to this file after each successful fetch.
