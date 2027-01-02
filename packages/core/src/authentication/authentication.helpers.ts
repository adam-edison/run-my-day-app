import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  type AuthenticationOutcome,
  type PasswordLength,
} from './authentication.domain';

export function checkPasswordLength(password: string): PasswordLength {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return 'tooShort';
  }

  if (password.length > MAX_PASSWORD_LENGTH) {
    return 'tooLong';
  }

  return 'allowed';
}

export function toComparableInvitationCode(code: string): string {
  return code.trim().toLowerCase();
}

export function hasEmptyFields(fields: Record<string, string>): boolean {
  const values = Object.values(fields);
  return values.includes('');
}

export function toEmptyFieldsFailure(fields: Record<string, string>) {
  const entries = Object.entries(fields);
  const emptyEntries = entries.filter(([, value]) => value === '');
  const labels = emptyEntries.map(([label]) => label);

  return { type: 'emptyFields' as const, labels };
}

export function toFailureContents(outcome: AuthenticationOutcome) {
  if (outcome.type === 'succeeded') {
    return {};
  }

  return { failure: outcome };
}

export function toUnexpectedErrorContents(error: unknown) {
  return { unexpectedError: { error } };
}
