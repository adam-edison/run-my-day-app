import { screen, within } from '@testing-library/react-native';

import { ThemeChoiceFake } from '../../_fakes/theme/theme-choice.fake';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the colors of routines', () => {
  it.each([
    { theme: 'light', plain: '#FFFDF8', striped: '#F9F4E9' },
    { theme: 'dark', plain: '#333333', striped: '#434343' },
  ] as const)(
    'have the background $plain, and $striped on every second routine, in the $theme theme',
    async ({ theme, plain, striped }) => {
      const morning = toRoutine('morning', 'Morning routine', []);
      const evening = toRoutine('evening', 'Evening routine', []);
      const bedtime = toRoutine('bedtime', 'Bedtime', []);
      const { clients } = createRoutineClients([morning, evening, bedtime], []);
      const themeChoice = new ThemeChoiceFake(theme);

      await openTasks({ ...clients, themeChoice }, '/routines');

      const links = within(await screen.findByLabelText('Routines')).getAllByRole('link');
      expect(links).toHaveLength(3);
      expect(links[0]?.parent).toHaveStyle({ backgroundColor: plain });
      expect(links[1]?.parent).toHaveStyle({ backgroundColor: striped });
      expect(links[2]?.parent).toHaveStyle({ backgroundColor: plain });
    }
  );

  it.each([
    { theme: 'light', ink: '#2A2116', softInk: '#74674F' },
    { theme: 'dark', ink: '#D8D8D6', softInk: '#B0B0AE' },
  ] as const)(
    'show a Ready task in $ink, and a Done task in $softInk, in the $theme theme',
    async ({ theme, ink, softInk }) => {
      const stretch = toTask('stretch', 'Stretch', [5]);
      const shower = { ...toTask('shower', 'Shower', [5]), status: 'done' as const };
      const morning = toRoutine('morning', 'Morning routine', [stretch, shower]);
      const { clients } = createRoutineClients([morning], [stretch, shower]);
      const themeChoice = new ThemeChoiceFake(theme);

      await openTasks({ ...clients, themeChoice }, '/routines/morning');

      expect(await screen.findByText('Stretch')).toHaveStyle({ color: ink });
      expect(screen.getByText('Shower')).toHaveStyle({ color: softInk });
    }
  );
});
