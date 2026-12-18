import type { ThemeChoice } from '@run-my-day/core/theme';

import type { ThemeChoiceInterface } from '../../../src/theme/theme.domain';

export class ThemeChoiceFake implements ThemeChoiceInterface {
  private choice: ThemeChoice;

  constructor(choice: ThemeChoice = 'system') {
    this.choice = choice;
  }

  read(): ThemeChoice {
    return this.choice;
  }

  save(choice: ThemeChoice): void {
    this.choice = choice;
  }
}
