import type { AuthenticationOutcome, SignInCredentials } from '../authentication/authentication';

export interface SignInEffects {
  afterSignIn(): void;
}

export type SignInFailure =
  Exclude<AuthenticationOutcome, { kind: 'succeeded' }> | { kind: 'emptyFields'; labels: string[] };

interface SignInContents {
  credentials: SignInCredentials;
  failure: SignInFailure | null;
  unexpectedError: { error: unknown } | null;
}

type SignInEvent = { type: 'submitted'; credentials: SignInCredentials };

export interface SignInMachineTypes {
  context: SignInContents;
  events: SignInEvent;
}

export const initialSignInContents: SignInContents = {
  credentials: { email: '', password: '' },
  failure: null,
  unexpectedError: null,
};
