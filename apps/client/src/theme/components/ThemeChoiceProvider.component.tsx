import type { ThemeChoice } from '@run-my-day/core/theme';
import { type PropsWithChildren, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import { ThemeChoiceContext } from '../theme-choice.context';
import { FocusRing } from './FocusRing.component';

export function ThemeChoiceProvider({ children }: PropsWithChildren) {
  const { themeChoice } = useAppClients();
  const [choice, setChoice] = useState(() => themeChoice.read());
  const state = useMemo(
    () => ({
      choice,
      choose: (nextChoice: ThemeChoice) => {
        themeChoice.save(nextChoice);
        setChoice(nextChoice);
      },
    }),
    [choice, themeChoice]
  );

  return (
    <ThemeChoiceContext value={state}>
      <FocusRing />
      {children}
    </ThemeChoiceContext>
  );
}
