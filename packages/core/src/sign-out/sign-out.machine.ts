import { assign, fromPromise, setup } from 'xstate';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
} from '../authentication/authentication';
import { toFailureContents } from '../authentication/authentication.helpers';
import {
  initialSignOutContents,
  type SignOutEffects,
  type SignOutMachineTypes,
} from './sign-out.domain';

export function createSignOutMachine(
  authentication: AuthenticationInterface,
  effects: SignOutEffects
) {
  return setup({
    types: {} as SignOutMachineTypes,
    actors: {
      signOut: fromPromise<AuthenticationOutcome>(({ signal }) => authentication.signOut(signal)),
    },
    actions: {
      clearFailure: assign({ failure: null, unexpectedError: null }),
      afterSignOut: () => effects.afterSignOut(),
    },
  }).createMachine({
    context: initialSignOutContents,
    initial: 'ready',
    states: {
      ready: {
        on: {
          submitted: { target: 'signingOut', actions: 'clearFailure' },
        },
      },
      signingOut: {
        invoke: {
          src: 'signOut',
          onDone: [
            {
              guard: ({ event }) => event.output.kind === 'succeeded',
              target: 'signedOut',
              actions: 'afterSignOut',
            },
            {
              target: 'ready',
              actions: assign(({ event }) => toFailureContents(event.output)),
            },
          ],
          onError: {
            target: 'ready',
            actions: assign({ unexpectedError: ({ event }) => ({ error: event.error }) }),
          },
        },
      },
      signedOut: { type: 'final' },
    },
  });
}
