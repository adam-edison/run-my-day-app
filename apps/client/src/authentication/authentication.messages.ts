import {
  checkPasswordLength,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  type PasswordProblem,
  type PasswordRefusalReason,
  type RefusalReason,
} from '@run-my-day/core/authentication';
import type { CreateAccountFailure } from '@run-my-day/core/create-account';
import type { SignInFailure } from '@run-my-day/core/sign-in';
import type { SignOutFailure } from '@run-my-day/core/sign-out';

import { SERVER_UNREACHABLE_MESSAGE } from '../server-connection/server-connection.domain';

const PASSWORD_PROBLEM_MESSAGES: Record<PasswordProblem, string> = {
  tooShort: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
  tooLong: `Use at most ${MAX_PASSWORD_LENGTH} characters.`,
};

const PASSWORD_REFUSAL_MESSAGES: Record<PasswordRefusalReason, string> = {
  passwordTooShort: 'The server needs a longer password.',
  passwordTooLong: 'The server needs a shorter password.',
};

const REFUSAL_MESSAGES: Record<RefusalReason, string> = {
  wrongCredentials: 'The email or password is wrong.',
  accountExists: 'An account with this email already exists.',
  ...PASSWORD_REFUSAL_MESSAGES,
  other: 'The server could not complete the request.',
};

const ACCOUNT_CREATION_UNREACHABLE_MESSAGE =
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

  if (failure.type === 'passwordProblem') {
    return PASSWORD_PROBLEM_MESSAGES[failure.problem];
  }

  return unreachableMessage;
}

export function toCreateAccountMessages(password: string, failure: CreateAccountFailure | null) {
  const passwordMessage = toTypedPasswordMessage(password) ?? toPasswordRefusalMessage(failure);
  const formFailure = isPasswordFailure(failure) ? null : failure;
  const errorMessage = toErrorMessage(formFailure, ACCOUNT_CREATION_UNREACHABLE_MESSAGE);

  return { errorMessage, passwordMessage };
}

function toTypedPasswordMessage(password: string): string | null {
  const length = checkPasswordLength(password);
  if (password === '' || length === 'allowed') {
    return null;
  }

  return PASSWORD_PROBLEM_MESSAGES[length];
}

function toPasswordRefusalMessage(failure: CreateAccountFailure | null): string | null {
  if (failure?.type === 'refused' && isPasswordRefusal(failure.reason)) {
    return PASSWORD_REFUSAL_MESSAGES[failure.reason];
  }

  return null;
}

function isPasswordFailure(failure: CreateAccountFailure | null): boolean {
  if (failure?.type === 'passwordProblem') {
    return true;
  }

  return failure?.type === 'refused' && isPasswordRefusal(failure.reason);
}

function isPasswordRefusal(reason: RefusalReason): reason is PasswordRefusalReason {
  return reason in PASSWORD_REFUSAL_MESSAGES;
}
