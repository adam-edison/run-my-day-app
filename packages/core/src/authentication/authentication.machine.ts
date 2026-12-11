import { assertEvent, assign, enqueueActions, fromPromise, raise, setup } from 'xstate';

import {
  type AuthenticationContents,
  type AuthenticationEffects,
  type AuthenticationFailure,
  type AuthenticationInterface,
  type AuthenticationMachineTypes,
  type AuthenticationRequest,
  type AuthenticationResponse,
  type FormRequestKind,
  initialAuthenticationContents,
} from './authentication.domain';

const authenticationMachine = setup({
  types: {} as AuthenticationMachineTypes,
  actors: {
    sendRequest: fromPromise<AuthenticationResponse, AuthenticationRequest>(missingImplementation),
  },
  actions: {
    afterSignIn: missingEffect,
    afterSignOut: missingEffect,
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
          {
            guard: ({ context }) => hasEmptyFields(context, 'signIn'),
            actions: assign({ failure: ({ context }) => toEmptyFieldsFailure(context, 'signIn') }),
          },
          {
            actions: raise(({ context }) => ({
              type: 'requestValidated',
              request: { kind: 'signIn', credentials: context.signIn },
            })),
          },
        ],
        accountSubmitted: [
          {
            guard: ({ context }) => hasEmptyFields(context, 'signUp'),
            actions: assign({ failure: ({ context }) => toEmptyFieldsFailure(context, 'signUp') }),
          },
          {
            actions: raise(({ context }) => ({
              type: 'requestValidated',
              request: { kind: 'signUp', account: context.account },
            })),
          },
        ],
        signOutSubmitted: {
          actions: raise({ type: 'requestValidated', request: { kind: 'signOut' } }),
        },
        requestValidated: {
          target: 'sending',
          actions: assign({ failure: null, unexpectedError: null }),
        },
      },
    },
    sending: {
      invoke: {
        src: 'sendRequest',
        input: ({ event }) => {
          assertEvent(event, 'requestValidated');
          return event.request;
        },
        onDone: {
          target: 'idle',
          actions: enqueueActions(({ enqueue, event }) => {
            const { request, outcome } = event.output;

            if (outcome.kind !== 'succeeded') {
              enqueue.assign({ failure: { request, ...outcome } });
              return;
            }

            enqueue.assign(initialAuthenticationContents);

            if (request === 'signOut') {
              enqueue('afterSignOut');
              return;
            }
            enqueue('afterSignIn');
          }),
        },
        onError: {
          target: 'idle',
          actions: assign({ unexpectedError: ({ event }) => ({ error: event.error }) }),
        },
      },
    },
  },
});

export function createAuthenticationMachine(
  authentication: AuthenticationInterface,
  effects: AuthenticationEffects
) {
  return authenticationMachine.provide({
    actions: {
      afterSignIn: () => effects.afterSignIn(),
      afterSignOut: () => effects.afterSignOut(),
    },
    actors: {
      sendRequest: fromPromise(async ({ input, signal }) => {
        const outcome = await sendRequest(authentication, input, signal);
        return { request: input.kind, outcome };
      }),
    },
  });
}

function sendRequest(
  authentication: AuthenticationInterface,
  request: AuthenticationRequest,
  signal: AbortSignal
) {
  switch (request.kind) {
    case 'signIn':
      return authentication.signIn(request.credentials, signal);
    case 'signUp':
      return authentication.signUp(request.account, signal);
    case 'signOut':
      return authentication.signOut(signal);
  }
}

function toRequiredFields(
  context: AuthenticationContents,
  request: FormRequestKind
): Record<string, string> {
  if (request === 'signIn') {
    return { Email: context.signIn.email, Password: context.signIn.password };
  }

  const { name, email, password } = context.account;
  return { Name: name, Email: email, Password: password };
}

function findEmptyFields(context: AuthenticationContents, request: FormRequestKind): string[] {
  const fields = toRequiredFields(context, request);
  const labels = Object.keys(fields);
  return labels.filter(label => fields[label] === '');
}

function hasEmptyFields(context: AuthenticationContents, request: FormRequestKind): boolean {
  const labels = findEmptyFields(context, request);
  return labels.length > 0;
}

function toEmptyFieldsFailure(
  context: AuthenticationContents,
  request: FormRequestKind
): AuthenticationFailure {
  const labels = findEmptyFields(context, request);
  return { request, kind: 'emptyFields', labels };
}

function missingEffect(_args: unknown, _params: undefined): never {
  throw new Error('Provide the authentication effects before starting the machine.');
}

function missingImplementation(): never {
  throw new Error('Provide the authentication actor before starting the machine.');
}
