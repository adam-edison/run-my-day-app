import { createActor } from 'xstate';

import { createStoreSnapshot } from '../store/store-snapshot';
import type {
  AuthenticationEffects,
  AuthenticationInterface,
  AuthenticationStore,
} from './authentication.domain';
import { createAuthenticationMachine } from './authentication.machine';

export function createAuthenticationStore(
  authentication: AuthenticationInterface,
  effects: AuthenticationEffects
): AuthenticationStore {
  const machine = createAuthenticationMachine(authentication, effects);
  const actor = createActor(machine);
  actor.start();
  const getSnapshot = createStoreSnapshot(() => actor.getSnapshot());

  return {
    send(event) {
      actor.send(event);
    },
    getSnapshot,
    subscribe(listener) {
      const subscription = actor.subscribe(listener);
      return () => subscription.unsubscribe();
    },
  };
}
