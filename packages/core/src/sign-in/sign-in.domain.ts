import type { AuthenticationOutcome, SignInCredentials } from '../authentication/authentication';

type SignInRejection = Exclude<AuthenticationOutcome, { type: 'succeeded' }>;

export type SignInFailure = SignInRejection | { type: 'emptyFields'; labels: string[] };

export interface SignInContents {
  credentials: SignInCredentials;
  failure: SignInFailure | null;
  unexpectedError: { error: unknown } | null;
}

export type SignInEvent =
  | { type: 'submitted'; credentials: SignInCredentials }
  | { type: 'accepted' }
  | { type: 'refused'; rejection: SignInRejection }
  | { type: 'crashed'; error: unknown };

export interface SignInMachineTypes {
  context: SignInContents;
  events: SignInEvent;
}

export interface SignInPieceInput {
  context: SignInContents;
  event: SignInEvent;
}

export const initialSignInContents: SignInContents = {
  credentials: { email: '', password: '' },
  failure: null,
  unexpectedError: null,
};
