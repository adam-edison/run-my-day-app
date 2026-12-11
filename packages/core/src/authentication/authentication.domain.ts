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
  signIn(credentials: SignInCredentials, signal?: AbortSignal): Promise<AuthenticationOutcome>;
  signUp(account: NewAccount, signal: AbortSignal): Promise<AuthenticationOutcome>;
  signOut(signal: AbortSignal): Promise<AuthenticationOutcome>;
}

export interface SignInEffects {
  afterSignIn(): void;
}
