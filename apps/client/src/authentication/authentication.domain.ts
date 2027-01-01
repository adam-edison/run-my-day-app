import type { MusicStoreInterface } from '@run-my-day/core/music-player';
import type { NewAccount, SignInCredentials } from '@run-my-day/core/authentication';
import type { CreateAccountFailure } from '@run-my-day/core/create-account';
import type { SignInFailure } from '@run-my-day/core/sign-in';
import type { SignOutFailure } from '@run-my-day/core/sign-out';
import type { createAuthClient } from 'better-auth/client';
import type { ReactNode } from 'react';

import type { AreaMemoryInterface } from '../navigation/area-memory.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export type AuthenticationFormFailure =
  SignInFailure | Exclude<CreateAccountFailure, { type: 'passwordProblem' }> | SignOutFailure;

export interface EmailFieldProps {
  value: string;
  onChangeText: (email: string) => void;
}

export interface PasswordFieldProps {
  value: string;
  autoComplete: 'current-password' | 'new-password';
  onChangeText: (password: string) => void;
  onSubmit: () => void;
  errorMessage?: string | null;
  hint?: string;
  aboveInput?: ReactNode;
}

export interface AuthenticationSubmitProps {
  title: string;
  busyTitle: string;
  errorMessage: string;
  isBusy: boolean;
  onPress: () => void;
}

export type PasswordScore = 0 | 1 | 2 | 3 | 4;

export interface PasswordStrengthMeterProps {
  score: PasswordScore | null;
}

export interface PasswordEstimator {
  score(password: string, userInputs: string[]): PasswordScore;
}

export interface PasswordStrengthInterface {
  loadEstimator(): Promise<PasswordEstimator>;
}

export type SessionState = 'signed-in' | 'signed-out' | 'expired' | 'unconfirmed';

export interface SessionStateInterface {
  getSnapshot(): SessionState;
  getUserName(): string;
  getUserId(): string | null;
  subscribe(onChange: () => void): () => void;
}

export interface BetterAuthClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface BetterAuthRequestResult {
  error: { code?: string } | null;
}

export type BetterAuthErrorCode = keyof ReturnType<typeof createAuthClient>['$ERROR_CODES'];

export interface BetterAuthSessionSnapshot {
  data: { user: { id: string; name: string } } | null;
  isPending: boolean;
  error: { status: number } | null;
}

export interface BetterAuthInterface {
  readonly client: {
    signIn: {
      email(
        credentials: SignInCredentials,
        options: { signal?: AbortSignal }
      ): Promise<BetterAuthRequestResult>;
    };
    signUp: {
      email(
        account: NewAccount,
        options: { signal?: AbortSignal }
      ): Promise<BetterAuthRequestResult>;
    };
    signOut(options: { fetchOptions: { signal?: AbortSignal } }): Promise<BetterAuthRequestResult>;
    useSession: {
      readonly value: BetterAuthSessionSnapshot | undefined;
      listen(onChange: () => void): () => void;
    };
    $store: {
      notify(signal: '$sessionSignal'): void;
    };
  };
}

export interface BetterAuthAdapterInput {
  betterAuth: BetterAuthInterface;
}

export interface RememberedSignInInterface {
  isSaved(): boolean;
  hasSignedIn(): boolean;
  save(): void;
  expire(): void;
  remove(): void;
}

export const RETURN_ADDRESS_KEY = 'return-address';

export const KEPT_INPUT_OWNER_KEY = 'owner';

export interface KeptInputInterface {
  keep(key: string, value: unknown): void;
  read(key: string): unknown;
  remove(key: string): void;
  clear(): void;
}

export interface SignInReloadInterface {
  reloadSignIn(): void;
}

export interface AuthenticationEffectsInput {
  rememberedSignIn: RememberedSignInInterface;
  signInReload: SignInReloadInterface;
  keptInput: KeptInputInterface;
  musicStore: MusicStoreInterface;
  areaMemory: AreaMemoryInterface;
}
