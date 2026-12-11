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
