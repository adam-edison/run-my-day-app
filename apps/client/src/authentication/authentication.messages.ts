import type { RefusalReason } from '@run-my-day/core/authentication';
import type { CreateAccountFailure } from '@run-my-day/core/create-account';
import type { SignInFailure } from '@run-my-day/core/sign-in';
import type { SignOutFailure } from '@run-my-day/core/sign-out';

import { SERVER_UNREACHABLE_MESSAGE } from '../server-connection/server-connection.domain';

const REFUSAL_MESSAGES: Record<RefusalReason, string> = {
  wrongCredentials: 'The email or password is wrong.',
  accountExists: 'An account with this email already exists.',
  other: 'The server could not complete the request.',
};

export const ACCOUNT_CREATION_UNREACHABLE_MESSAGE =
  `${SERVER_UNREACHABLE_MESSAGE}. ` +
  'Your account may already exist. Try again. ' +
  'If the email is already used, sign in instead.';

export const AUTHENTICATION_UNREACHABLE_MESSAGE = `${SERVER_UNREACHABLE_MESSAGE}.`;

export function toErrorMessage(
  failure: SignInFailure | CreateAccountFailure | SignOutFailure | null,
  unreachableMessage: string
): string {
  if (failure === null) {
    return '';
  }

  if (failure.type === 'refused') {
    return REFUSAL_MESSAGES[failure.reason];
  }

  if (failure.type === 'emptyFields') {
    const labels = failure.labels.join(', ');

    return `Fill in: ${labels}`;
  }

  return unreachableMessage;
}
