import type { ReactNode } from 'react';
import type { Href } from 'expo-router';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface AuthenticationLayoutProps {
  title: string;
  children: ReactNode;
  alternateRoute: {
    href: Href;
    label: string;
  };
  isSending: boolean;
}

export interface AuthenticationSendingProviderProps {
  children: ReactNode;
}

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

export type AuthenticationResult = { errorMessage: string | null } | { serverUnreachable: true };

export interface AuthenticationRequest {
  send: () => Promise<AuthenticationResult>;
  onSuccess: () => void;
  unreachableMessage?: string;
}

export type SessionState = 'signed-in' | 'signed-out' | 'unconfirmed';

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface NewAccount extends SignInCredentials {
  name: string;
}

export interface SessionStateInterface {
  getSnapshot(): SessionState;
  subscribe(onChange: () => void): () => void;
}

export interface BetterAuthClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface BetterAuthRequestResult {
  error: { message?: string; statusText: string } | null;
}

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

export interface AuthenticationInterface {
  signIn(credentials: SignInCredentials, signal?: AbortSignal): Promise<AuthenticationResult>;
  signUp(account: NewAccount, signal?: AbortSignal): Promise<AuthenticationResult>;
  signOut(signal?: AbortSignal): Promise<AuthenticationResult>;
}

export interface RememberedSignInInterface {
  isSaved(): boolean;
  save(): void;
  remove(): void;
}

export interface SignInReloadInterface {
  reloadSignIn(): void;
}
