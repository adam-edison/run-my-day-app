import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  NewAccount,
  SignInCredentials,
  SignInEffects,
} from '@run-my-day/core/authentication';
import type { createAuthClient } from 'better-auth/client';
import type { RefObject } from 'react';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface EmailFieldProps {
  value: string;
  onChangeText: (email: string) => void;
}

export interface PasswordFieldProps {
  value: string;
  autoComplete: 'current-password' | 'new-password';
  onChangeText: (password: string) => void;
  onSubmit: () => void;
}

export type SessionState = 'signed-in' | 'signed-out' | 'unconfirmed';

export interface SessionStateInterface {
  getSnapshot(): SessionState;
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
  data: object | null;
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
  };
}

export interface BetterAuthAdapterInput {
  betterAuth: BetterAuthInterface;
}

export interface RememberedSignInInterface {
  isSaved(): boolean;
  save(): void;
  remove(): void;
}

export interface SignInReloadInterface {
  reloadSignIn(): void;
}

export type SignInFailure =
  Exclude<AuthenticationOutcome, { kind: 'succeeded' }> | { kind: 'emptyFields'; labels: string[] };

export interface SignInResult {
  isSignedIn: boolean;
  failure: SignInFailure | null;
}

export interface SignInRequest {
  credentials: SignInCredentials;
  authentication: AuthenticationInterface;
  effects: SignInEffects;
  signal: AbortSignal;
  sendingLock: RefObject<boolean>;
}
