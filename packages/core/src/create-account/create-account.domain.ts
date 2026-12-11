import type { AuthenticationOutcome, NewAccount } from '../authentication/authentication';

export type CreateAccountFailure =
  Exclude<AuthenticationOutcome, { kind: 'succeeded' }> | { kind: 'emptyFields'; labels: string[] };

interface CreateAccountContents {
  account: NewAccount;
  failure: CreateAccountFailure | null;
  unexpectedError: { error: unknown } | null;
}

type CreateAccountEvent = { type: 'submitted'; account: NewAccount };

export interface CreateAccountMachineTypes {
  context: CreateAccountContents;
  events: CreateAccountEvent;
}

export const initialCreateAccountContents: CreateAccountContents = {
  account: { name: '', email: '', password: '' },
  failure: null,
  unexpectedError: null,
};
