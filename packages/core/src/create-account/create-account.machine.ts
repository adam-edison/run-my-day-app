import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  NewAccount,
  SignInEffects,
} from '../authentication/authentication';
import {
  checkPasswordLength,
  hasEmptyFields,
  toEmptyFieldsFailure,
  toFailureContents,
  toUnexpectedErrorContents,
} from '../authentication/authentication.helpers';
import {
  initialCreateAccountContents,
  type CreateAccountEvent,
  type CreateAccountMachineTypes,
  type CreateAccountPieceInput,
} from './create-account.domain';

export function createCreateAccountMachine(
  authentication: AuthenticationInterface,
  effects: SignInEffects
) {
  return setup({
    types: {} as CreateAccountMachineTypes,
    actors: { signUp: createCreateAccountRequest(authentication) },
    guards: {
      accountEmpty: hasEmptySubmittedAccount,
      passwordRefused: hasSubmittedPasswordProblem,
    },
    actions: {
      recordEmptyAccount: assign(toEmptyAccountContents),
      recordPasswordProblem: assign(toPasswordProblemContents),
      recordAccount: assign(toAccountContents),
      recordRefusal: assign(toRefusalContents),
      recordCrash: assign(toCrashContents),
      afterSignIn: () => effects.afterSignIn(),
    },
  }).createMachine({
    context: initialCreateAccountContents,
    initial: 'editing',
    states: {
      editing: {
        on: {
          submitted: [
            { guard: 'accountEmpty', actions: 'recordEmptyAccount' },
            { guard: 'passwordRefused', actions: 'recordPasswordProblem' },
            { target: 'creatingAccount', actions: 'recordAccount' },
          ],
        },
      },
      creatingAccount: {
        invoke: { src: 'signUp', input: readAccount },
        on: {
          accepted: { target: 'accountCreated', actions: 'afterSignIn' },
          refused: { target: 'editing', actions: 'recordRefusal' },
          crashed: { target: 'editing', actions: 'recordCrash' },
        },
      },
      accountCreated: { type: 'final' },
    },
  });
}

function hasEmptySubmittedAccount({ event }: CreateAccountPieceInput): boolean {
  assertEvent(event, 'submitted');
  const fields = toLabeledFields(event.account);
  return hasEmptyFields(fields);
}

function toEmptyAccountContents({ event }: CreateAccountPieceInput) {
  assertEvent(event, 'submitted');
  const fields = toLabeledFields(event.account);
  const failure = toEmptyFieldsFailure(fields);

  return { failure };
}

function hasSubmittedPasswordProblem({ event }: CreateAccountPieceInput): boolean {
  assertEvent(event, 'submitted');
  return checkPasswordLength(event.account.password) !== 'allowed';
}

function toPasswordProblemContents({ event }: CreateAccountPieceInput) {
  assertEvent(event, 'submitted');
  const problem = checkPasswordLength(event.account.password);

  if (problem === 'allowed') {
    return {};
  }

  return { failure: { type: 'passwordProblem' as const, problem } };
}

function toAccountContents({ event }: CreateAccountPieceInput) {
  assertEvent(event, 'submitted');
  return { account: event.account, failure: null, unexpectedError: null };
}

function toRefusalContents({ event }: CreateAccountPieceInput) {
  assertEvent(event, 'refused');
  return toFailureContents(event.rejection);
}

function toCrashContents({ event }: CreateAccountPieceInput) {
  assertEvent(event, 'crashed');
  return toUnexpectedErrorContents(event.error);
}

function readAccount({ context }: CreateAccountPieceInput): NewAccount {
  return context.account;
}

function createCreateAccountRequest(authentication: AuthenticationInterface) {
  return fromCallback<CreateAccountEvent, NewAccount>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptCreateAccount(authentication, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptCreateAccount(
  authentication: AuthenticationInterface,
  account: NewAccount,
  signal: AbortSignal
): Promise<CreateAccountEvent> {
  try {
    const outcome = await authentication.signUp(account, signal);
    return toAccountAnswerEvent(outcome);
  } catch (error) {
    return { type: 'crashed', error };
  }
}

function toAccountAnswerEvent(outcome: AuthenticationOutcome): CreateAccountEvent {
  if (outcome.type === 'succeeded') {
    return { type: 'accepted' };
  }

  return { type: 'refused', rejection: outcome };
}

function toLabeledFields({ name, email, password }: NewAccount) {
  return { Name: name, Email: email, Password: password };
}
