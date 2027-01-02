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
  type SignUpRulesApiInterface,
} from './create-account.domain';

export function createCreateAccountMachine(
  authentication: AuthenticationInterface,
  signUpRulesApi: SignUpRulesApiInterface,
  effects: SignInEffects
) {
  return setup({
    types: {} as CreateAccountMachineTypes,
    actors: {
      readSignUpRules: createSignUpRulesRequest(signUpRulesApi),
      signUp: createCreateAccountRequest(authentication),
    },
    guards: {
      accountEmpty: hasEmptySubmittedAccount,
      passwordRefused: hasSubmittedPasswordProblem,
    },
    actions: {
      recordInvitationCodeNeed: assign({ needsInvitationCode: true }),
      recordEmptyAccount: assign(toEmptyAccountContents),
      recordPasswordProblem: assign({ failure: { type: 'passwordProblem' } }),
      recordAccount: assign(toAccountContents),
      recordRefusal: assign(toRefusalContents),
      recordCrash: assign(toCrashContents),
      afterSignIn: () => effects.afterSignIn(),
    },
  }).createMachine({
    context: initialCreateAccountContents,
    invoke: { src: 'readSignUpRules' },
    on: {
      invitationCodeNeeded: { actions: 'recordInvitationCodeNeed' },
      crashed: { actions: 'recordCrash' },
    },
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

function hasEmptySubmittedAccount({ context, event }: CreateAccountPieceInput): boolean {
  assertEvent(event, 'submitted');
  const fields = toLabeledFields(event.account, context.needsInvitationCode);
  return hasEmptyFields(fields);
}

function toEmptyAccountContents({ context, event }: CreateAccountPieceInput) {
  assertEvent(event, 'submitted');
  const fields = toLabeledFields(event.account, context.needsInvitationCode);
  const failure = toEmptyFieldsFailure(fields);

  return { failure };
}

function hasSubmittedPasswordProblem({ event }: CreateAccountPieceInput): boolean {
  assertEvent(event, 'submitted');
  return checkPasswordLength(event.account.password) !== 'allowed';
}

function toAccountContents({ event }: CreateAccountPieceInput) {
  assertEvent(event, 'submitted');
  return { account: event.account, failure: null, unexpectedError: null };
}

function toRefusalContents({ context, event }: CreateAccountPieceInput) {
  assertEvent(event, 'refused');
  const needsInvitationCode = context.needsInvitationCode || isCodeRefusal(event.rejection);
  return { ...toFailureContents(event.rejection), needsInvitationCode };
}

function isCodeRefusal(outcome: AuthenticationOutcome): boolean {
  return outcome.type === 'refused' && outcome.reason === 'invitationCodeRefused';
}

function toCrashContents({ event }: CreateAccountPieceInput) {
  assertEvent(event, 'crashed');
  return toUnexpectedErrorContents(event.error);
}

function readAccount({ context }: CreateAccountPieceInput): NewAccount {
  return context.account;
}

function createSignUpRulesRequest(signUpRulesApi: SignUpRulesApiInterface) {
  return fromCallback<CreateAccountEvent>(({ sendBack }) => {
    const controller = new AbortController();
    void attemptReadSignUpRules(signUpRulesApi, controller.signal, sendBack);
    return () => controller.abort();
  });
}

async function attemptReadSignUpRules(
  signUpRulesApi: SignUpRulesApiInterface,
  signal: AbortSignal,
  sendBack: (event: CreateAccountEvent) => void
): Promise<void> {
  try {
    const { needsInvitationCode } = await signUpRulesApi.readRules(signal);

    if (needsInvitationCode) {
      sendBack({ type: 'invitationCodeNeeded' });
    }
  } catch (error) {
    sendBack({ type: 'crashed', error });
  }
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

function toLabeledFields(account: NewAccount, needsInvitationCode: boolean) {
  const { name, email, password, invitationCode = '' } = account;
  const fields = { Name: name, Email: email, Password: password };
  return needsInvitationCode ? { ...fields, 'Invitation code': invitationCode } : fields;
}
