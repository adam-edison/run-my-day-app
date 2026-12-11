import type { AuthenticationOutcome, SignInCredentials } from '../authentication/authentication';

export interface SignInEffects {
  afterSignIn(): void;
}

export type SignInFailure =
  Exclude<AuthenticationOutcome, { kind: 'succeeded' }> | { kind: 'emptyFields'; labels: string[] };

interface SignInContents extends SignInCredentials {
  failure: SignInFailure | null;
  unexpectedError: { error: unknown } | null;
}

type SignInEvent =
  { type: 'fieldChanged'; field: keyof SignInCredentials; value: string } | { type: 'submitted' };

export interface SignInMachineTypes {
  context: SignInContents;
  events: SignInEvent;
}

export const initialSignInContents: SignInContents = {
  email: '',
  password: '',
  failure: null,
  unexpectedError: null,
};
