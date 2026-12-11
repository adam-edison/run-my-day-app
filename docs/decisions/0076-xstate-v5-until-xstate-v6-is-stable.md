# DR-0076: XState v5 Until XState v6 Is Stable

**Status:** Accepted  
**Date:** 2026-12-05

## Context and Problem Statement

XState actors run the client behavior (DR-0005). XState v5 is the current stable version, and XState v6 is in beta. Which XState version does the project use?

## Considered Options

- XState v5
- XState v6

## Decision Outcome

Chosen option: "XState v5", because v5 is the stable version, and the v6 APIs may still change.

### Consequences

- Good, because a later move to v6 changes only the core package.
- Good, because the move to v6 will be protected by behavior tests that must exist before the move. The tests will send events and check the state and effects through the core package's own API, so they will run unchanged before and after the move.
- Good, because before the move, each parallel actor will need tests that check that an event in one region leaves the other regions unchanged, and model-based tests will generate a path through every state.
- Good, because Stately's baseline tool records each machine's behavior under v5, and its verify tool replays the traces under v6 and reports any difference.
- Bad, because XState has no supported way to install v5 and v6 together, so the core package moves from v5 to v6 in one step.
- Bad, because v6 cannot read state saved by v5, so tests must check that real saved state converts to v6 and that the day then continues from where it stopped.

## Pros and Cons of the Options

### XState v5

- Good, because XState v5 is still supported.

### XState v6

- Bad, because it is in beta, and its APIs may still change.
- Bad, because v6 changes how a transition inside one region of a parallel state behaves.

## Assumptions

None.

## Sources

### [Frequently asked questions (XState v6)](https://stately.ai/docs/xstate/v6/faq)

Retrieved 2026-11-27.

- XState v6 is in beta.

  > Not yet. v6 is in beta and is published under the `beta` dist-tag, so `npm install xstate@beta` gets the current release.

- v6 APIs may still change.

  > APIs may still change before the stable release.

- XState v5 is the current stable version.

  > XState v5 is still supported; use it if you need a stable version today …

- XState has no supported way to install v5 and v6 together.

  > There is no supported dual-install story.

- v6 cannot read state saved by v5.

  > The internal snapshot shape changed and v5 persisted snapshots are not binary-compatible with v6 …

### [Migrate from XState v5 to v6](https://stately.ai/docs/xstate/v6/xstate-v5-to-v6)

Retrieved 2026-11-27.

- XState v6 is in beta.

  > XState v6 is currently in beta (`npm install xstate@beta`).

- v6 changes how a transition inside one region of a parallel state behaves.

  > A transition whose targets stay inside one region of a parallel state exits and reenters that region only.

- Saved v5 state must be converted for v6.

  > v6 does not read that shape, so convert those entries with …

- Stately's baseline and verify tools compare a migrated machine with the v5 original.

  > `baseline` and `verify` check that a migrated machine behaves like the v5 original.

### [Migrate from XState v5 to v6 (prod.stately.ai)](https://prod.stately.ai/docs/xstate/v6/xstate-v5-to-v6)

Retrieved 2026-11-27.

- The baseline tool records each machine's behavior under v5.

  > `baseline` loads the v5 module under XState v5, generates event sequences, and records a trace of each one.

- The verify tool replays the traces under v6 and reports any difference.

  > `verify` loads the migrated module under XState v6, replays the same sequences, and compares the traces step by step.

### [Graph & Paths](https://stately.ai/docs/graph)

Retrieved 2026-11-27.

- Model-based tests generate a path through every state.

  > Returns the shortest path from the initial state to every reachable state.
  >
  > Path generation enables model-based testing - generating test cases directly from your state machine.
