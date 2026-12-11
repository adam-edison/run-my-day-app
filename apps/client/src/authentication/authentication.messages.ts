import type {
  AuthenticationFailure,
  AuthenticationRequestKind,
  RefusalReason,
} from '@run-my-day/core/authentication';

import { SERVER_UNREACHABLE_MESSAGE } from '../server-connection/server-connection.domain';

const REFUSAL_MESSAGES: Record<RefusalReason, string> = {
  wrongCredentials: 'The email or password is wrong.',
  accountExists: 'An account with this email already exists.',
  other: 'The server could not complete the request.',
};

const LOST_ANSWER_MESSAGE =
  `${SERVER_UNREACHABLE_MESSAGE}. ` +
  'Your account may already exist. Try again. ' +
  'If the email is already used, sign in instead.';

const UNREACHABLE_MESSAGES: Record<AuthenticationRequestKind, string> = {
  signIn: `${SERVER_UNREACHABLE_MESSAGE}.`,
  signUp: LOST_ANSWER_MESSAGE,
  signOut: `${SERVER_UNREACHABLE_MESSAGE}.`,
};

export function toErrorMessage(
  failure: AuthenticationFailure | null,
  request: AuthenticationRequestKind
): string | null {
  if (failure?.request !== request) {
    return null;
  }

  if (failure.kind === 'refused') {
    return REFUSAL_MESSAGES[failure.reason];
  }

  if (failure.kind === 'emptyFields') {
    const labels = failure.labels.join(', ');
    return `Fill in: ${labels}`;
  }

  return UNREACHABLE_MESSAGES[request];
}
