export const MIN_PASSWORD_LENGTH = 16;
export const MAX_PASSWORD_LENGTH = 128;

export type PasswordProblem = 'tooShort' | 'tooLong';

export type PasswordLength = PasswordProblem | 'allowed';

export type PasswordRefusalReason = 'passwordTooShort' | 'passwordTooLong';

export const INVITATION_CODE_REFUSED = 'INVITATION_CODE_REFUSED';

export type RefusalReason =
  'wrongCredentials' | 'accountExists' | 'invitationCodeRefused' | PasswordRefusalReason | 'other';

type AuthenticationRejection =
  { type: 'refused'; reason: RefusalReason } | { type: 'serverUnreachable' };

export type AuthenticationOutcome = { type: 'succeeded' } | AuthenticationRejection;

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface NewAccount extends SignInCredentials {
  name: string;
  invitationCode?: string;
}

export interface AuthenticationInterface {
  signIn(credentials: SignInCredentials, signal?: AbortSignal): Promise<AuthenticationOutcome>;
  signUp(account: NewAccount, signal: AbortSignal): Promise<AuthenticationOutcome>;
  signOut(signal: AbortSignal): Promise<AuthenticationOutcome>;
}

export interface SignInEffects {
  afterSignIn(): void;
}
