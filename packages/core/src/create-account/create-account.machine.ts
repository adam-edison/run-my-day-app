import { assertEvent, assign, fromPromise, setup } from 'xstate';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  NewAccount,
} from '../authentication/authentication';
import {
  hasEmptyFields,
  toEmptyFieldsFailure,
  toFailureContents,
} from '../authentication/authentication.helpers';
import type { SignInEffects } from '../sign-in/sign-in';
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
      fieldsEmpty: ({ context }) => {
        const fields = toLabeledFields(context);

        return hasEmptyFields(fields);
      },
    },
    actions: {
      recordEmptyAccountFields: assign({
        failure: ({ context }) => {
          const fields = toLabeledFields(context);

          return toEmptyFieldsFailure(fields);
        },
      }),
      recordUnexpectedAccountCreationError: assign({
        unexpectedError: (_, unexpectedError: { error: unknown }) => unexpectedError,
      }),
      clearAccountFailure: assign({ failure: null, unexpectedError: null }),
      changeAccountField: assign(({ context, event }) => {
        assertEvent(event, 'fieldChanged');
        return { ...context, [event.field]: event.value };
      }),
      recordAccountFailure: assign((_, outcome: AuthenticationOutcome) =>
        toFailureContents(outcome)
      ),
      afterAccountCreated: () => effects.afterSignIn(),
    },
  }).createMachine({
    context: initialCreateAccountContents,
    initial: 'editing',
    on: {
      fieldChanged: { actions: 'changeAccountField' },
    },
    states: {
      editing: {
        on: {
          submitted: [
            { guard: 'fieldsEmpty', actions: 'recordEmptyAccountFields' },
            { target: 'creatingAccount', actions: 'clearAccountFailure' },
          ],
        },
      },
      creatingAccount: {
        invoke: {
          src: 'signUp',
          input: ({ context }) => ({
            name: context.name,
            email: context.email,
            password: context.password,
          }),
          onDone: [
            {
              guard: ({ event }) => event.output.kind === 'succeeded',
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
            actions: {
              type: 'recordUnexpectedAccountCreationError',
              params: ({ event }) => ({ error: event.error }),
            },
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
