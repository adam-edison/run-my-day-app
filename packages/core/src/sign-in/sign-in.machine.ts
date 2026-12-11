import { assertEvent, assign, fromPromise, setup } from 'xstate';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  SignInCredentials,
} from '../authentication/authentication';
import {
  hasEmptyFields,
  toEmptyFieldsFailure,
  toFailureContents,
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
      fieldsEmpty: ({ context }) => {
        const fields = toLabeledFields(context);

        return hasEmptyFields(fields);
      },
    },
    actions: {
      recordEmptyCredentials: assign({
        failure: ({ context }) => {
          const fields = toLabeledFields(context);

          return toEmptyFieldsFailure(fields);
        },
      }),
      recordUnexpectedSignInError: assign({
        unexpectedError: (_, unexpectedError: { error: unknown }) => unexpectedError,
      }),
      clearSignInFailure: assign({ failure: null, unexpectedError: null }),
      changeCredential: assign(({ context, event }) => {
        assertEvent(event, 'fieldChanged');
        return { ...context, [event.field]: event.value };
      }),
      recordSignInFailure: assign((_, outcome: AuthenticationOutcome) =>
        toFailureContents(outcome)
      ),
      afterSignIn: () => effects.afterSignIn(),
    },
  }).createMachine({
    context: initialSignInContents,
    initial: 'editing',
    on: {
      fieldChanged: { actions: 'changeCredential' },
    },
    states: {
      editing: {
        on: {
          submitted: [
            { guard: 'fieldsEmpty', actions: 'recordEmptyCredentials' },
            { target: 'signingIn', actions: 'clearSignInFailure' },
          ],
        },
      },
      signingIn: {
        invoke: {
          src: 'signIn',
          input: ({ context }) => ({ email: context.email, password: context.password }),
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
            actions: {
              type: 'recordUnexpectedSignInError',
              params: ({ event }) => ({ error: event.error }),
            },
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
