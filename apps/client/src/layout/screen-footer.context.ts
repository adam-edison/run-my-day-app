import { createContext, type ReactNode } from 'react';

export const ScreenFooterContext = createContext<((footer: ReactNode) => void) | null>(null);
