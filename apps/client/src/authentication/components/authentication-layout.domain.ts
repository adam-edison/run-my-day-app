import type { ReactNode } from 'react';

export interface AuthenticationLayoutProps {
  title: string;
  children: ReactNode;
  alternateRoute: {
    prompt: string;
    pathname: '/sign-in' | '/create-account';
    label: string;
  };
  isSending: boolean;
  isLong?: boolean;
}
