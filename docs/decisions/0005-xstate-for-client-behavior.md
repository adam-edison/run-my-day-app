# DR-0005: XState for Client State

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05

## Context and Problem Statement

Client state changes only in response to events. Inputs arrive from many sources at once: user actions, audio events, timer ticks, server messages, and online and offline changes, and race conditions between them must be prevented. What stores the client state?

## Considered Options

- XState actors
- Redux Toolkit
- Zustand
- A hand-written reducer
- statecharts.sh
- superstate

## Decision Outcome

Chosen option: "XState actors", because each state then defines which events it accepts, so race conditions are fewer.

### Consequences

- Good, because actors run without a screen, so most logic is covered by fast unit tests.
- Good, because the same actors run on Android, iOS, and web from a shared core package.
- Bad, because each developer needs to learn statecharts and XState.
- Bad, because effects such as audio playback, storage, and network calls are carried out by the platform shell, outside the actors.
- Bad, because the core package's own API is maintained as a separate layer over XState, since only the core package imports XState.

## Pros and Cons of the Options

### XState actors

- Good, because each actor is a statechart with nested and parallel states.
- Good, because actors communicate only through events, and an event that the current state does not allow is ignored.

### Redux Toolkit

- Good, because it is the standard way to write Redux logic, and it works with the Redux DevTools Extension.
- Bad, because states, allowed events, nested states, parallel states, and timers would be built by hand.

### Zustand

- Good, because it is a small, fast store, and its hook works anywhere without providers.
- Bad, because states, allowed events, nested states, parallel states, and timers would be built by hand.

### A hand-written reducer

- Good, because React's useReducer moves the state update logic into one pure function outside the component.
- Bad, because states, allowed events, nested states, parallel states, and timers would be built by hand.

### statecharts.sh

- Good, because it is a small statechart library.
- Bad, because its adoption is small.
- Bad, because its page does not mention actors.

### superstate

- Good, because it is a type-safe statechart library.
- Bad, because its adoption is small.
- Bad, because its README does not mention actors.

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
