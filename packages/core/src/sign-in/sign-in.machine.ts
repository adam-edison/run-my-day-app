import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  SignInCredentials,
  SignInEffects,
} from '../authentication/authentication';
import { hasEmptyFields, toEmptyFieldsFailure } from '../authentication/authentication.helpers';
import {
  initialSignInContents,
  type SignInEvent,
  type SignInMachineTypes,
  type SignInPieceInput,
} from './sign-in.domain';

export function createSignInMachine(
  authentication: AuthenticationInterface,
  effects: SignInEffects
) {
  return setup({
    types: {} as SignInMachineTypes,
    actors: { sendSignIn: createSignInRequest(authentication) },
    guards: { credentialsEmpty: hasEmptySubmittedCredentials },
    actions: {
      recordEmptyCredentials: assign(toEmptyCredentialsContents),
      recordCredentials: assign(toCredentialsContents),
      recordRefusal: assign(toRefusalContents),
      recordCrash: assign(toCrashContents),
      afterSignIn: () => effects.afterSignIn(),
    },
  }).createMachine({
    context: initialSignInContents,
    initial: 'editing',
    states: {
      editing: {
        on: {
          submitted: [
            { guard: 'credentialsEmpty', actions: 'recordEmptyCredentials' },
            { target: 'signingIn', actions: 'recordCredentials' },
          ],
        },
      },
      signingIn: {
        invoke: { src: 'sendSignIn', input: readCredentials },
        on: {
          accepted: { target: 'signedIn', actions: 'afterSignIn' },
          refused: { target: 'editing', actions: 'recordRefusal' },
          crashed: { target: 'crashed', actions: 'recordCrash' },
        },
      },
      signedIn: { type: 'final' },
      crashed: {},
    },
  });
}

function hasEmptySubmittedCredentials({ event }: SignInPieceInput): boolean {
  assertEvent(event, 'submitted');
  const fields = toLabeledFields(event.credentials);
  return hasEmptyFields(fields);
}

function toEmptyCredentialsContents({ event }: SignInPieceInput) {
  assertEvent(event, 'submitted');
  const fields = toLabeledFields(event.credentials);
  const failure = toEmptyFieldsFailure(fields);

  return { failure };
}

function toCredentialsContents({ event }: SignInPieceInput) {
  assertEvent(event, 'submitted');
  return { credentials: event.credentials, failure: null };
}

function toRefusalContents({ event }: SignInPieceInput) {
  assertEvent(event, 'refused');
  return { failure: event.rejection };
}

function toCrashContents({ event }: SignInPieceInput) {
  assertEvent(event, 'crashed');
  return { unexpectedError: { error: event.error } };
}

function readCredentials({ context }: SignInPieceInput): SignInCredentials {
  return context.credentials;
}

function createSignInRequest(authentication: AuthenticationInterface) {
  return fromCallback<SignInEvent, SignInCredentials>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptSignIn(authentication, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptSignIn(
  authentication: AuthenticationInterface,
  credentials: SignInCredentials,
  signal: AbortSignal
): Promise<SignInEvent> {
  try {
    const outcome = await authentication.signIn(credentials, signal);
    return toAnswerEvent(outcome);
  } catch (error) {
    return { type: 'crashed', error };
  }
}

function toAnswerEvent(outcome: AuthenticationOutcome): SignInEvent {
  if (outcome.type === 'succeeded') {
    return { type: 'accepted' };
  }

  return { type: 'refused', rejection: outcome };
}

function toLabeledFields({ email, password }: SignInCredentials) {
  return { Email: email, Password: password };
}
