import type {
  AuthenticationOutcome,
  NewAccount,
  PasswordProblem,
} from '../authentication/authentication';

type CreateAccountRejection = Exclude<AuthenticationOutcome, { type: 'succeeded' }>;

export type CreateAccountFailure =
  | CreateAccountRejection
  | { type: 'emptyFields'; labels: string[] }
  | { type: 'passwordProblem'; problem: PasswordProblem };

interface CreateAccountContents {
  account: NewAccount;
  failure: CreateAccountFailure | null;
  unexpectedError: { error: unknown } | null;
}

export type CreateAccountEvent =
  | { type: 'submitted'; account: NewAccount }
  | { type: 'accepted' }
  | { type: 'refused'; rejection: CreateAccountRejection }
  | { type: 'crashed'; error: unknown };

export interface CreateAccountMachineTypes {
  context: CreateAccountContents;
  events: CreateAccountEvent;
}

export interface CreateAccountPieceInput {
  context: CreateAccountContents;
  event: CreateAccountEvent;
}

export const initialCreateAccountContents: CreateAccountContents = {
  account: { name: '', email: '', password: '' },
  failure: null,
  unexpectedError: null,
};
