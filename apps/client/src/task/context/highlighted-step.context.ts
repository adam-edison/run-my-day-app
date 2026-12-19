import { createContext, useContext } from 'react';

export const HighlightedStepContext = createContext<string | null>(null);

export function useHighlightedStep(): string | null {
  return useContext(HighlightedStepContext);
}
