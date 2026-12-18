import { createContext } from 'react';

import type { ThemeChoiceState } from './theme.domain';

export const ThemeChoiceContext = createContext<ThemeChoiceState | null>(null);
