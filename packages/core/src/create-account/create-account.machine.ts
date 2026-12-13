import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  NewAccount,
  SignInEffects,
} from '../authentication/authentication';
import {
  hasEmptyFields,
  toEmptyFieldsFailure,
  toFailureContents,
  toUnexpectedErrorContents,
} from '../authentication/authentication.helpers';
import { loadOrSaveFirstSettings } from '../day-and-time-screen/first-use-settings.helpers';
import {
  initialCreateAccountContents,
  type CreateAccountEvent,
  type FirstSettingsClients,
  type CreateAccountMachineTypes,
  type CreateAccountPieceInput,
} from './create-account.domain';

export function createCreateAccountMachine(
  authentication: AuthenticationInterface,
  effects: SignInEffects,
  settingsClients: FirstSettingsClients
) {
  return setup({
    types: {} as CreateAccountMachineTypes,
    actors: {
      signUp: createCreateAccountRequest(authentication),
      saveFirstSettings: createFirstSettingsRequest(settingsClients),
    },
    guards: { accountEmpty: hasEmptySubmittedAccount },
    actions: {
      recordEmptyAccount: assign(toEmptyAccountContents),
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
            { target: 'creatingAccount', actions: 'recordAccount' },
          ],
        },
      },
      creatingAccount: {
        invoke: { src: 'signUp', input: readAccount },
        on: {
          accepted: { target: 'savingFirstSettings' },
          refused: { target: 'editing', actions: 'recordRefusal' },
          crashed: { target: 'editing', actions: 'recordCrash' },
        },
      },
      savingFirstSettings: {
        invoke: { src: 'saveFirstSettings' },
        on: { firstSettingsFinished: { target: 'accountCreated', actions: 'afterSignIn' } },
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

function createFirstSettingsRequest(settingsClients: FirstSettingsClients) {
  return fromCallback<CreateAccountEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const saved = saveFirstSettings(settingsClients, controller.signal);
    void saved.then(sendBack);

    return () => controller.abort();
  });
}

async function saveFirstSettings(
  settingsClients: FirstSettingsClients,
  signal: AbortSignal
): Promise<CreateAccountEvent> {
  const saving = loadOrSaveFirstSettings({ ...settingsClients, signal });
  await saving.catch(() => []);
  return { type: 'firstSettingsFinished' };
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
