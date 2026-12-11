import type {
  SessionState,
  SessionStateInterface,
} from '../../../src/authentication/authentication.domain';

export function createSessionFake(initialState: SessionState) {
  let state = initialState;
  const listeners = new Set<() => void>();

  const session = {
    getSnapshot() {
      return state;
    },
    subscribe(listener) {
      listeners.add(listener);

      function unsubscribe(): void {
        listeners.delete(listener);
      }

      return unsubscribe;
    },
    publish(nextState: SessionState) {
      state = nextState;
      for (const listener of listeners) {
        listener();
      }
    },
  } satisfies SessionStateInterface & { publish(state: SessionState): void };

  return session;
}
