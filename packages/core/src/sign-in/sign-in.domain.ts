import type {
  AuthenticationOutcome,
  SignInCredentials,
} from '../authentication/authentication.domain';

export type SignInFailure =
  Exclude<AuthenticationOutcome, { type: 'succeeded' }> | { type: 'emptyFields'; labels: string[] };

export type SignInState =
  | { type: 'editing'; failure: SignInFailure | null }
  | { type: 'signingIn' }
  | { type: 'signedIn' }
  | { type: 'crashed'; error: unknown }
  | { type: 'left' };

export type SignInEvent =
  | { type: 'submitted'; credentials: SignInCredentials }
  | { type: 'answered'; outcome: AuthenticationOutcome }
  | { type: 'failedUnexpectedly'; error: unknown }
  | { type: 'left' };

export type SignInEffect =
  | { type: 'none' }
  | { type: 'sendSignIn'; credentials: SignInCredentials }
  | { type: 'finishSignIn' };

export interface SignInStep {
  state: SignInState;
  effect: SignInEffect;
}

export const initialSignInState: SignInState = { type: 'editing', failure: null };
