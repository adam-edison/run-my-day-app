import {
  checkPasswordLength,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  type PasswordProblem,
  type PasswordRefusalReason,
  type RefusalReason,
} from '@run-my-day/core/authentication';
import type { CreateAccountFailure } from '@run-my-day/core/create-account';

import { SERVER_UNREACHABLE_MESSAGE } from '../server-connection/server-connection.domain';
import type { AuthenticationFormFailure } from './authentication.domain';

const PASSWORD_PROBLEM_MESSAGES: Record<PasswordProblem, string> = {
  tooShort: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
  tooLong: `Use at most ${MAX_PASSWORD_LENGTH} characters.`,
};

const PASSWORD_REFUSAL_MESSAGES: Record<PasswordRefusalReason, string> = {
  passwordTooShort: 'This password is too short. Use a longer password.',
  passwordTooLong: 'This password is too long. Use a shorter password.',
};

const INVITATION_CODE_MESSAGE =
  'This invitation code does not work. ' + 'Ask the person who invited you for a new one.';

const REFUSAL_MESSAGES: Record<RefusalReason, string> = {
  wrongCredentials: 'The email or password is wrong.',
  accountExists: 'An account with this email already exists.',
  invitationCodeRefused: INVITATION_CODE_MESSAGE,
  ...PASSWORD_REFUSAL_MESSAGES,
  other: 'The server could not complete the request.',
};

const ACCOUNT_CREATION_UNREACHABLE_MESSAGE =
  `${SERVER_UNREACHABLE_MESSAGE}. ` +
  'Your account may already exist. Try again. ' +
  'If the email is already used, sign in instead.';

export const AUTHENTICATION_UNREACHABLE_MESSAGE = `${SERVER_UNREACHABLE_MESSAGE}.`;

export function toErrorMessage(
  failure: AuthenticationFormFailure | null,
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

export function toCreateAccountMessages(password: string, failure: CreateAccountFailure | null) {
  const passwordHint = toPasswordHint(password);
  const passwordError = toPasswordError(password, failure);
  const formFailure = toFormFailure(failure);
  const errorMessage = toErrorMessage(formFailure, ACCOUNT_CREATION_UNREACHABLE_MESSAGE);

  return { errorMessage, passwordHint, passwordError };
}

function toPasswordHint(password: string): string {
  if (checkPasswordLength(password) === 'tooLong') {
    return PASSWORD_PROBLEM_MESSAGES.tooLong;
  }

  return PASSWORD_PROBLEM_MESSAGES.tooShort;
}

function toPasswordError(password: string, failure: CreateAccountFailure | null): string | null {
  if (failure?.type !== 'passwordProblem') {
    return toPasswordRefusalMessage(failure);
  }

  const length = checkPasswordLength(password);
  if (length === 'allowed') {
    return null;
  }

  return PASSWORD_PROBLEM_MESSAGES[length];
}

function toFormFailure(failure: CreateAccountFailure | null): AuthenticationFormFailure | null {
  if (failure?.type === 'passwordProblem' || toPasswordRefusalMessage(failure) !== null) {
    return null;
  }

  return failure;
}

function toPasswordRefusalMessage(failure: CreateAccountFailure | null): string | null {
  if (failure?.type === 'refused' && isPasswordRefusal(failure.reason)) {
    return PASSWORD_REFUSAL_MESSAGES[failure.reason];
  }

  return null;
}

function isPasswordRefusal(reason: RefusalReason): reason is PasswordRefusalReason {
  return reason in PASSWORD_REFUSAL_MESSAGES;
}
