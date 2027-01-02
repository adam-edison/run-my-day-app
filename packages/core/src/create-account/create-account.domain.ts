import type { AuthenticationOutcome, NewAccount } from '../authentication/authentication';
import type { SignUpRules } from '../contract/contract';

export interface SignUpRulesApiInterface {
  readRules(signal: AbortSignal): Promise<SignUpRules>;
}

type CreateAccountRejection = Exclude<AuthenticationOutcome, { type: 'succeeded' }>;

export type CreateAccountFailure =
  CreateAccountRejection | { type: 'emptyFields'; labels: string[] } | { type: 'passwordProblem' };

interface CreateAccountContents {
  account: NewAccount;
  needsInvitationCode: boolean;
  failure: CreateAccountFailure | null;
  unexpectedError: { error: unknown } | null;
}

export type CreateAccountEvent =
  | { type: 'invitationCodeNeeded' }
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
  needsInvitationCode: false,
  failure: null,
  unexpectedError: null,
};
