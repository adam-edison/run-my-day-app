# DR-0080: Doppler CLI Token in the macOS Keychain

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

Doppler passes the development secrets to the app when the app starts (DR-0079). The Doppler CLI needs a token to fetch the secrets. Where is the Doppler token stored?

## Considered Options

- The Doppler CLI token from signing in, stored in the macOS Keychain
- A Doppler service token in the shell profile

## Decision Outcome

Chosen option: "The Doppler CLI token from signing in, stored in the macOS Keychain", because the token is then stored only in the Keychain, not in a file.

### Consequences

- Good, because the developer signs in to Doppler once.

## Pros and Cons of the Options

### The Doppler CLI token from signing in, stored in the macOS Keychain

- Good, because the Doppler CLI stores its token in the macOS Keychain.

### A Doppler service token in the shell profile

- Bad, because the token would be stored in a readable file.

## Assumptions

None.

## Sources

### [December 2020 Product Updates | Doppler Changelog](https://www.doppler.com/changes/december-2020-updates)

Retrieved 2026-11-27.

- The Doppler CLI stores its token in the macOS Keychain.

  > Starting in v3.16.0, CLI Tokens are now securely stored in the OS Keyring instead of the file system for macOS, Linux, and Windows.

### [cli/pkg/configuration/config.go at master · DopplerHQ/cli](https://github.com/DopplerHQ/cli/blob/master/pkg/configuration/config.go)

Retrieved 2026-11-27.

- The Doppler CLI stores its token in the macOS Keychain.

  > Saving %s to system keyring
