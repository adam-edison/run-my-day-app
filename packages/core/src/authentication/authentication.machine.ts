import { assign, fromPromise, setup } from 'xstate';

import {
  type AuthenticationContents,
  type AuthenticationEffects,
  type AuthenticationInterface,
  type AuthenticationMachineTypes,
  type AuthenticationOutcome,
  type AuthenticationRequestKind,
  initialAuthenticationContents,
  type NewAccount,
  type SignInCredentials,
} from './authentication.domain';

export function createAuthenticationMachine(
  authentication: AuthenticationInterface,
  effects: AuthenticationEffects
) {
  return setup({
    types: {} as AuthenticationMachineTypes,
    actors: {
      signIn: fromPromise<AuthenticationOutcome, SignInCredentials>(({ input, signal }) =>
        authentication.signIn(input, signal)
      ),
      signUp: fromPromise<AuthenticationOutcome, NewAccount>(({ input, signal }) =>
        authentication.signUp(input, signal)
      ),
      signOut: fromPromise<AuthenticationOutcome>(({ signal }) => authentication.signOut(signal)),
    },
    guards: {
      signInFieldsEmpty: ({ context }) => hasEmptySignInFields(context),
      accountFieldsEmpty: ({ context }) => hasEmptyAccountFields(context),
    },
    actions: {
      recordEmptySignInFields: assign({ failure: ({ context }) => toSignInFieldsFailure(context) }),
      recordEmptyAccountFields: assign({
        failure: ({ context }) => toAccountFieldsFailure(context),
      }),
      clearFailure: assign({ failure: null, unexpectedError: null }),
      clearForms: assign(initialAuthenticationContents),
      afterSignIn: () => effects.afterSignIn(),
      afterAccountCreated: () => effects.afterSignIn(),
      afterSignOut: () => effects.afterSignOut(),
    },
  }).createMachine({
    context: initialAuthenticationContents,
    initial: 'idle',
    on: {
      signInFieldChanged: {
        actions: assign({
          signIn: ({ context, event }) => ({ ...context.signIn, [event.field]: event.value }),
        }),
      },
      accountFieldChanged: {
        actions: assign({
          account: ({ context, event }) => ({ ...context.account, [event.field]: event.value }),
        }),
      },
    },
    states: {
      idle: {
        on: {
          signInSubmitted: [
            { guard: 'signInFieldsEmpty', actions: 'recordEmptySignInFields' },
            { target: 'signingIn', actions: 'clearFailure' },
          ],
          accountSubmitted: [
            { guard: 'accountFieldsEmpty', actions: 'recordEmptyAccountFields' },
            { target: 'signingUp', actions: 'clearFailure' },
          ],
          signOutSubmitted: { target: 'signingOut', actions: 'clearFailure' },
        },
      },
      signingIn: {
        invoke: {
          src: 'signIn',
          input: ({ context }) => context.signIn,
          onDone: [
            {
              guard: ({ event }) => isSucceeded(event.output),
              target: 'idle',
              actions: ['clearForms', 'afterSignIn'],
            },
            {
              target: 'idle',
              actions: assign(({ event }) => toFailureContents('signIn', event.output)),
            },
          ],
          onError: {
            target: 'idle',
            actions: assign({ unexpectedError: ({ event }) => ({ error: event.error }) }),
          },
        },
      },
      signingUp: {
        invoke: {
          src: 'signUp',
          input: ({ context }) => context.account,
          onDone: [
            {
              guard: ({ event }) => isSucceeded(event.output),
              target: 'idle',
              actions: ['clearForms', 'afterAccountCreated'],
            },
            {
              target: 'idle',
              actions: assign(({ event }) => toFailureContents('signUp', event.output)),
            },
          ],
          onError: {
            target: 'idle',
            actions: assign({ unexpectedError: ({ event }) => ({ error: event.error }) }),
          },
        },
      },
      signingOut: {
        invoke: {
          src: 'signOut',
          onDone: [
            {
              guard: ({ event }) => isSucceeded(event.output),
              target: 'idle',
              actions: ['clearForms', 'afterSignOut'],
            },
            {
              target: 'idle',
              actions: assign(({ event }) => toFailureContents('signOut', event.output)),
            },
          ],
          onError: {
            target: 'idle',
            actions: assign({ unexpectedError: ({ event }) => ({ error: event.error }) }),
          },
        },
      },
    },
  });
}

function hasEmptySignInFields(context: AuthenticationContents): boolean {
  const labels = findEmptySignInFields(context);
  return labels.length > 0;
}

function hasEmptyAccountFields(context: AuthenticationContents): boolean {
  const labels = findEmptyAccountFields(context);
  return labels.length > 0;
}

function toSignInFieldsFailure(context: AuthenticationContents): AuthenticationContents['failure'] {
  const labels = findEmptySignInFields(context);
  return { request: 'signIn', kind: 'emptyFields', labels };
}

function toAccountFieldsFailure(
  context: AuthenticationContents
): AuthenticationContents['failure'] {
  const labels = findEmptyAccountFields(context);
  return { request: 'signUp', kind: 'emptyFields', labels };
}

function findEmptySignInFields({ signIn }: AuthenticationContents): string[] {
  const fields = { Email: signIn.email, Password: signIn.password };
  return findEmptyFields(fields);
}

function findEmptyAccountFields({ account }: AuthenticationContents): string[] {
  const fields = { Name: account.name, Email: account.email, Password: account.password };
  return findEmptyFields(fields);
}

function findEmptyFields(fields: Record<string, string>): string[] {
  const labels = Object.keys(fields);
  return labels.filter(label => fields[label] === '');
}

function isSucceeded(outcome: AuthenticationOutcome): boolean {
  return outcome.kind === 'succeeded';
}

function toFailureContents(
  request: AuthenticationRequestKind,
  outcome: AuthenticationOutcome
): Partial<AuthenticationContents> {
  if (outcome.kind === 'succeeded') {
    return {};
  }

  return { failure: { request, ...outcome } };
}
