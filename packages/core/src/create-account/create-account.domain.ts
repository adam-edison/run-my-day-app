import type { AuthenticationOutcome, NewAccount } from '../authentication/authentication';

export type CreateAccountFailure =
  Exclude<AuthenticationOutcome, { kind: 'succeeded' }> | { kind: 'emptyFields'; labels: string[] };

interface CreateAccountContents extends NewAccount {
  failure: CreateAccountFailure | null;
  unexpectedError: { error: unknown } | null;
}

type CreateAccountEvent =
  { type: 'fieldChanged'; field: keyof NewAccount; value: string } | { type: 'submitted' };

export interface CreateAccountMachineTypes {
  context: CreateAccountContents;
  events: CreateAccountEvent;
}

export const initialCreateAccountContents: CreateAccountContents = {
  name: '',
  email: '',
  password: '',
  failure: null,
  unexpectedError: null,
};
