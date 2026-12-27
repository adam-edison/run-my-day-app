import type { ReactNode } from 'react';
import type { Href } from 'expo-router';

export interface AuthenticationLayoutProps {
  title: string;
  children: ReactNode;
  alternateRoute: {
    prompt: string;
    href: Href;
    label: string;
  };
  isSending: boolean;
  isLong?: boolean;
}
