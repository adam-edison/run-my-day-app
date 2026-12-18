import { type ThemeChoice, toThemeChoice } from '@run-my-day/core/theme';

import type { ThemeChoiceInterface } from '../theme.domain';

const THEME_CHOICE_KEY = 'run-my-day-theme';

export class ThemeChoiceClient implements ThemeChoiceInterface {
  read(): ThemeChoice {
    try {
      const storedChoice = localStorage.getItem(THEME_CHOICE_KEY);
      return toThemeChoice(storedChoice);
    } catch {
      return 'system';
    }
  }

  save(choice: ThemeChoice): void {
    try {
      localStorage.setItem(THEME_CHOICE_KEY, choice);
    } catch {
      return;
    }
  }
}
