import { assign, fromPromise, setup } from 'xstate';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  NewAccount,
} from '../authentication/authentication';
import {
  hasEmptyFields,
  toEmptyFieldsFailure,
  toFailureContents,
  toUnexpectedErrorContents,
} from '../authentication/authentication.helpers';
import type { SignInEffects } from '../authentication/authentication';
import {
  initialCreateAccountContents,
  type CreateAccountMachineTypes,
} from './create-account.domain';

export function createCreateAccountMachine(
  authentication: AuthenticationInterface,
  effects: SignInEffects
) {
  return setup({
    types: {} as CreateAccountMachineTypes,
    actors: {
      signUp: fromPromise<AuthenticationOutcome, NewAccount>(({ input, signal }) =>
        authentication.signUp(input, signal)
      ),
    },
    guards: {
      fieldsEmpty: ({ event }) => {
        const fields = toLabeledFields(event.account);

        return hasEmptyFields(fields);
      },
    },
    actions: {
      recordEmptyAccountFields: assign({
        failure: ({ event }) => {
          const fields = toLabeledFields(event.account);

          return toEmptyFieldsFailure(fields);
        },
      }),
      recordAccount: assign({
        account: ({ event }) => event.account,
        failure: null,
        unexpectedError: null,
      }),
      recordAccountFailure: assign((_, outcome: AuthenticationOutcome) =>
        toFailureContents(outcome)
      ),
      afterAccountCreated: () => effects.afterSignIn(),
    },
  }).createMachine({
    context: initialCreateAccountContents,
    initial: 'editing',
    states: {
      editing: {
        on: {
          submitted: [
            { guard: 'fieldsEmpty', actions: 'recordEmptyAccountFields' },
            { target: 'creatingAccount', actions: 'recordAccount' },
          ],
        },
      },
      creatingAccount: {
        invoke: {
          src: 'signUp',
          input: ({ context }) => context.account,
          onDone: [
            {
              guard: ({ event }) => event.output.type === 'succeeded',
              target: 'accountCreated',
              actions: 'afterAccountCreated',
            },
            {
              target: 'editing',
              actions: { type: 'recordAccountFailure', params: ({ event }) => event.output },
            },
          ],
          onError: {
            target: 'editing',
            actions: assign(({ event }) => toUnexpectedErrorContents(event.error)),
          },
        },
      },
      accountCreated: { type: 'final' },
    },
  });
}

function toLabeledFields({ name, email, password }: NewAccount) {
  return { Name: name, Email: email, Password: password };
}
