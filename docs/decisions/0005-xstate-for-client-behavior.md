# DR-0005: XState for Client Behavior

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-11

## Context and Problem Statement

Client behavior changes in response to events from many sources: user actions, server answers, timers, audio, and online and offline changes. Race conditions between them must be prevented, and the developer must be able to read each behavior. A trial on the sign-in feature compared XState, plain React hooks, and plain TypeScript step functions. Where does client behavior live, and how do screens run it?

## Considered Options

- XState actors for behavior, React state for plain values
- XState actors for all client state
- Plain TypeScript step functions, each with its own runner
- Plain React hooks
- Redux Toolkit
- Zustand
- statecharts.sh
- superstate

## Decision Outcome

Chosen option: "XState actors for behavior, React state for plain values", because each state then defines which events it accepts, and XState starts, cancels, and ignores late requests without code of our own.

### Consequences

- Good, because a second event that the current state does not accept is ignored by structure, not by hand-written checks.
- Good, because the official React bindings run each actor for the life of its screen, so leaving a screen stops its actor.
- Good, because statecharts with timers and parallel states are ready for the routine player.
- Bad, because each developer learns XState's machine configuration.
- Bad, because only behavior lives in actors: a value whose handling does not depend on the current state, such as a text field's contents, stays in React state.
- Bad, because effects such as audio playback, storage, and network calls are carried out by the platform shell through ports passed to each machine.

## Pros and Cons of the Options

### XState actors for behavior, React state for plain values

- Good, because a machine holds only the rules where the current state decides what an event does.

### XState actors for all client state

- Bad, because every keystroke in a form passes through an event and an action, which adds code without adding a guarantee.

### Plain TypeScript step functions, each with its own runner

- Good, because every decision is a plain function, like React's reducer, which moves the update logic into one function outside the component.
- Bad, because each feature carries its own code to start requests, cancel them, and notify the screen, and that code needs its own tests.

### Plain React hooks

- Bad, because each screen guards against double submits and late answers with refs and abort checks written by hand.

### Redux Toolkit

- Good, because it is the standard way to write Redux logic, and it works with the Redux DevTools Extension.
- Bad, because states, allowed events, nested states, parallel states, and timers would be built by hand.

### Zustand

- Good, because it is a small, fast store, and its hook works anywhere without providers.
- Bad, because states, allowed events, nested states, parallel states, and timers would be built by hand.

### statecharts.sh

- Good, because it is a small statechart library.
- Bad, because its adoption is small, and its page does not mention actors.

### superstate

- Good, because it is a type-safe statechart library.
- Bad, because its adoption is small, and its README does not mention actors.

## Assumptions

None.

## Sources

### [Getting Started with Redux Toolkit](https://redux.js.org/toolkit/introduction/getting-started)

Retrieved 2026-12-05.

- Redux Toolkit is the standard way to write Redux logic.

  > The Redux Toolkit package is intended to be the standard way to write Redux logic.

- Redux Toolkit works with the Redux DevTools Extension.

  > It can automatically combine your slice reducers, adds whatever Redux middleware you supply, includes redux-thunk by default, and enables use of the Redux DevTools Extension.

### [Introduction - Zustand](https://zustand.docs.pmnd.rs/learn/getting-started/introduction)

Retrieved 2026-12-05.

- Zustand is a small, fast store.

  > A small, fast, and scalable bearbones state management solution.

- Zustand's hook works anywhere without providers.

  > You can use the hook anywhere, without the need of providers.

### [useReducer - React](https://react.dev/reference/react/useReducer)

Retrieved 2026-12-05.

- useReducer moves the state update logic into one function outside the component.

  > `useReducer` is very similar to `useState`, but it lets you move the state update logic from event handlers into a single function outside of your component.

- The reducer is a pure function.

  > It must be pure, should take the state and action as arguments, and should return the next state.

### [Statecharts.sh](https://statecharts.sh)

Retrieved 2026-11-27.

- statecharts.sh is a small statechart library. Its page does not mention actors.

  > An open state chart specification and library.

### [npm downloads API: statecharts.sh](https://api.npmjs.org/downloads/point/last-month/statecharts.sh)

Retrieved 2026-11-27.

- statecharts.sh adoption is small.

  > {"downloads":16,"start":"2026-10-28","end":"2026-11-26","package":"statecharts.sh"}

### [GitHub - kossnocorp/superstate: Type-safe JavaScript statecharts library](https://github.com/kossnocorp/superstate)

Retrieved 2026-11-27.

- superstate is a statechart library. Its README does not mention actors.

  > Type-safe JavaScript statecharts library

### [npm downloads API: superstate](https://api.npmjs.org/downloads/point/last-month/superstate)

Retrieved 2026-11-27.

- superstate adoption is small.

  > {"downloads":88,"start":"2026-10-28","end":"2026-11-26","package":"superstate"}

### [@xstate/react](https://stately.ai/docs/xstate-react)

Retrieved 2026-12-11.

- The React bindings run an actor for the life of the component.

  > A React hook that creates an actor from the given `machine` and starts an actor that runs for the lifetime of the component.
