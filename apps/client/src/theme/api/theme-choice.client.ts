import type { ThemeChoice } from '@run-my-day/core/theme';

import type { ThemeChoiceInterface } from '../theme.domain';

export class ThemeChoiceClient implements ThemeChoiceInterface {
  read(): ThemeChoice {
    return 'system';
  }

  save(): void {}
}
