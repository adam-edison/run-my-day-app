import { useContext } from 'react';

import { ThemeChoiceContext } from '../theme-choice.context';
import type { ThemeChoiceState } from '../theme.domain';

export function useThemeChoice(): ThemeChoiceState {
  const state = useContext(ThemeChoiceContext);

  if (state === null) {
    throw new Error('ThemeChoiceContext provider is missing');
  }

  return state;
}
