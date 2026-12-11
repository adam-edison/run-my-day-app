import type {
  AuthenticationOutcome,
  SignInCredentials,
} from '../authentication/authentication.domain';

export type SignInFailure =
  Exclude<AuthenticationOutcome, { kind: 'succeeded' }> | { kind: 'emptyFields'; labels: string[] };

export type SignInState =
  | { name: 'editing'; failure: SignInFailure | null }
  | { name: 'signingIn' }
  | { name: 'signedIn' }
  | { name: 'crashed'; error: unknown }
  | { name: 'left' };

export type SignInEvent =
  | { type: 'submitted'; credentials: SignInCredentials }
  | { type: 'answered'; outcome: AuthenticationOutcome }
  | { type: 'failedUnexpectedly'; error: unknown }
  | { type: 'left' };

export type SignInEffect =
  | { kind: 'none' }
  | { kind: 'sendSignIn'; credentials: SignInCredentials }
  | { kind: 'finishSignIn' };

export interface SignInStep {
  state: SignInState;
  effect: SignInEffect;
}

export const initialSignInState: SignInState = { name: 'editing', failure: null };
