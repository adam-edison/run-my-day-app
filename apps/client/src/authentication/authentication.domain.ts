import type { ReactNode } from 'react';
import type { Href } from 'expo-router';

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

interface AuthenticationError {
  message?: string;
  statusText: string;
}

interface AuthenticationResult {
  error: AuthenticationError | null;
}

export interface AuthenticationRequest {
  send: (signal: AbortSignal) => Promise<AuthenticationResult>;
  unreachableMessage: string;
}

export type SessionState = 'signed-in' | 'signed-out' | 'unconfirmed';

export interface SessionCheckError {
  status?: number;
}

export interface SessionValidityCheck {
  data: unknown;
  isPending: boolean;
  error: SessionCheckError | null;
}

export interface SignedInState {
  isSignedIn: boolean;
}
