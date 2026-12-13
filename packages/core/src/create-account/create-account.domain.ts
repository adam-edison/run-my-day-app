import type { AuthenticationOutcome, NewAccount } from '../authentication/authentication';
import type { DayAndTimeApiInterface } from '../day-and-time-screen/day-and-time-screen.domain';

type CreateAccountRejection = Exclude<AuthenticationOutcome, { type: 'succeeded' }>;

export type CreateAccountFailure =
  CreateAccountRejection | { type: 'emptyFields'; labels: string[] };

interface CreateAccountContents {
  account: NewAccount;
  failure: CreateAccountFailure | null;
  unexpectedError: { error: unknown } | null;
}

export type CreateAccountEvent =
  | { type: 'submitted'; account: NewAccount }
  | { type: 'accepted' }
  | { type: 'firstSettingsFinished' }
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

export interface FirstSettingsClients {
  dayAndTimeApi: DayAndTimeApiInterface;
  deviceTimeZone: string;
}
