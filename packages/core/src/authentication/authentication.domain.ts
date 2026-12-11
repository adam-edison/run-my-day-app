export type RefusalReason = 'wrongCredentials' | 'accountExists' | 'other';

type AuthenticationRejection =
  { kind: 'refused'; reason: RefusalReason } | { kind: 'serverUnreachable' };

export type AuthenticationOutcome = { kind: 'succeeded' } | AuthenticationRejection;

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface NewAccount extends SignInCredentials {
  name: string;
}

export interface AuthenticationInterface {
  signIn(credentials: SignInCredentials, signal: AbortSignal): Promise<AuthenticationOutcome>;
  signUp(account: NewAccount, signal: AbortSignal): Promise<AuthenticationOutcome>;
  signOut(signal: AbortSignal): Promise<AuthenticationOutcome>;
}

export interface AuthenticationEffects {
  afterSignIn(): void;
  afterSignOut(): void;
}

export type AuthenticationRequest =
  | { kind: 'signIn'; credentials: SignInCredentials }
  | { kind: 'signUp'; account: NewAccount }
  | { kind: 'signOut' };

export type AuthenticationRequestKind = AuthenticationRequest['kind'];

export type AuthenticationFailure = { request: AuthenticationRequestKind } & (
  AuthenticationRejection | { kind: 'emptyFields'; labels: string[] }
);

export interface AuthenticationResponse {
  request: AuthenticationRequestKind;
  outcome: AuthenticationOutcome;
}

export type FormRequestKind = Exclude<AuthenticationRequestKind, 'signOut'>;

export interface AuthenticationContents {
  signIn: SignInCredentials;
  account: NewAccount;
  failure: AuthenticationFailure | null;
  unexpectedError: { error: unknown } | null;
}

interface AuthenticationState extends AuthenticationContents {
  phase: 'idle' | 'sending';
}

type AuthenticationEvent =
  | { type: 'signInFieldChanged'; field: keyof SignInCredentials; value: string }
  | { type: 'accountFieldChanged'; field: keyof NewAccount; value: string }
  | { type: 'signInSubmitted' }
  | { type: 'accountSubmitted' }
  | { type: 'signOutSubmitted' };

export interface AuthenticationStore {
  send(event: AuthenticationEvent): void;
  getSnapshot(): AuthenticationState;
  subscribe(listener: () => void): () => void;
}

export interface AuthenticationMachineTypes {
  context: AuthenticationContents;
  events: AuthenticationEvent | { type: 'requestValidated'; request: AuthenticationRequest };
}

export const initialAuthenticationContents: AuthenticationContents = {
  signIn: { email: '', password: '' },
  account: { name: '', email: '', password: '' },
  failure: null,
  unexpectedError: null,
};
