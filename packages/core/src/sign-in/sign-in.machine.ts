import { assign, fromPromise, setup } from 'xstate';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  SignInCredentials,
} from '../authentication/authentication';
import {
  hasEmptyFields,
  toEmptyFieldsFailure,
  toFailureContents,
  toUnexpectedErrorContents,
} from '../authentication/authentication.helpers';
import {
  initialSignInContents,
  type SignInEffects,
  type SignInMachineTypes,
} from './sign-in.domain';

export function createSignInMachine(
  authentication: AuthenticationInterface,
  effects: SignInEffects
) {
  return setup({
    types: {} as SignInMachineTypes,
    actors: {
      signIn: fromPromise<AuthenticationOutcome, SignInCredentials>(({ input, signal }) =>
        authentication.signIn(input, signal)
      ),
    },
    guards: {
      fieldsEmpty: ({ event }) => {
        const fields = toLabeledFields(event.credentials);

        return hasEmptyFields(fields);
      },
    },
    actions: {
      recordEmptyCredentials: assign({
        failure: ({ event }) => {
          const fields = toLabeledFields(event.credentials);

          return toEmptyFieldsFailure(fields);
        },
      }),
      recordCredentials: assign({
        credentials: ({ event }) => event.credentials,
        failure: null,
        unexpectedError: null,
      }),
      recordSignInFailure: assign((_, outcome: AuthenticationOutcome) =>
        toFailureContents(outcome)
      ),
      afterSignIn: () => effects.afterSignIn(),
    },
  }).createMachine({
    context: initialSignInContents,
    initial: 'editing',
    states: {
      editing: {
        on: {
          submitted: [
            { guard: 'fieldsEmpty', actions: 'recordEmptyCredentials' },
            { target: 'signingIn', actions: 'recordCredentials' },
          ],
        },
      },
      signingIn: {
        invoke: {
          src: 'signIn',
          input: ({ context }) => context.credentials,
          onDone: [
            {
              guard: ({ event }) => event.output.kind === 'succeeded',
              target: 'signedIn',
              actions: 'afterSignIn',
            },
            {
              target: 'editing',
              actions: { type: 'recordSignInFailure', params: ({ event }) => event.output },
            },
          ],
          onError: {
            target: 'editing',
            actions: assign(({ event }) => toUnexpectedErrorContents(event.error)),
          },
        },
      },
      signedIn: { type: 'final' },
    },
  });
}

function toLabeledFields({ email, password }: SignInCredentials) {
  return { Email: email, Password: password };
}
