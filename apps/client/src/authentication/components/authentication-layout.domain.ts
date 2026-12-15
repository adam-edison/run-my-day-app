import type { SignInEffects } from '@run-my-day/core/authentication';
import type { ReactNode } from 'react';
import type { Href } from 'expo-router';

interface AlternateRoute {
  prompt: string;
  href: Href;
  label: string;
}

export interface AuthenticationLayoutProps {
  title: string;
  children: ReactNode;
  alternateRoute?: AlternateRoute;
  isSending: boolean;
}

export interface SignInFormProps {
  effects: SignInEffects;
  alternateRoute?: AlternateRoute;
}
