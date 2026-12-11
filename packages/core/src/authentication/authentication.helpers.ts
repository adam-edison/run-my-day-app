import type { AuthenticationOutcome } from './authentication.domain';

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
