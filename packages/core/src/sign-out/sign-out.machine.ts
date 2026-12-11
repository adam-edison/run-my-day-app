import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
} from '../authentication/authentication';
import {
  toFailureContents,
  toUnexpectedErrorContents,
} from '../authentication/authentication.helpers';
import {
  initialSignOutContents,
  type SignOutEffects,
  type SignOutEvent,
  type SignOutMachineTypes,
  type SignOutPieceInput,
} from './sign-out.domain';

export function createSignOutMachine(
  authentication: AuthenticationInterface,
  effects: SignOutEffects
) {
  return setup({
    types: {} as SignOutMachineTypes,
    actors: { signOut: createSignOutRequest(authentication) },
    actions: {
      clearErrors: assign(toClearedContents),
      recordRefusal: assign(toRefusalContents),
      recordCrash: assign(toCrashContents),
      afterSignOut: () => effects.afterSignOut(),
    },
  }).createMachine({
    context: initialSignOutContents,
    initial: 'ready',
    states: {
      ready: {
        on: {
          submitted: { target: 'signingOut', actions: 'clearErrors' },
        },
      },
      signingOut: {
        invoke: { src: 'signOut' },
        on: {
          accepted: { target: 'signedOut', actions: 'afterSignOut' },
          refused: { target: 'ready', actions: 'recordRefusal' },
          crashed: { target: 'ready', actions: 'recordCrash' },
        },
      },
      signedOut: { type: 'final' },
    },
  });
}

function toClearedContents({ event }: SignOutPieceInput) {
  assertEvent(event, 'submitted');

  return initialSignOutContents;
}

function toRefusalContents({ event }: SignOutPieceInput) {
  assertEvent(event, 'refused');
  const contents = toFailureContents(event.rejection);

  return contents;
}

function toCrashContents({ event }: SignOutPieceInput) {
  assertEvent(event, 'crashed');
  const contents = toUnexpectedErrorContents(event.error);

  return contents;
}

function createSignOutRequest(authentication: AuthenticationInterface) {
  return fromCallback<SignOutEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptSignOut(authentication, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptSignOut(
  authentication: AuthenticationInterface,
  signal: AbortSignal
): Promise<SignOutEvent> {
  try {
    const outcome = await authentication.signOut(signal);
    const event = toSignOutAnswerEvent(outcome);

    return event;
  } catch (error) {
    return { type: 'crashed', error };
  }
}

function toSignOutAnswerEvent(outcome: AuthenticationOutcome): SignOutEvent {
  if (outcome.type === 'succeeded') {
    return { type: 'accepted' };
  }

  return { type: 'refused', rejection: outcome };
}
