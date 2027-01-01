import { userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { ThemeChoiceFake } from '../../_fakes/theme/theme-choice.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toSavableTask } from '../../_fixtures/task/savable-task';
import { openTasks } from '../../_fixtures/task/task-routes';

const monday = '2026-12-21T15:00:00.000Z';

describe('the clock button in the time field', () => {
  it.each([
    { theme: 'light', background: '#EADFC9', border: '#B9A98C' },
    { theme: 'dark', background: '#535353', border: '#6E6E6E' },
  ] as const)(
    'has the background $background and the border $border, and the X has neither, in the $theme theme',
    async ({ theme, background, border }) => {
      const task = {
        ...toSavableTask('Submit form', 'ready'),
        due: { date: '2026-12-22', time: '17:00', isOptional: false },
      };
      const taskApi = new TaskApiFake([task], monday);
      const clock = new ClockClientFake(new Date(monday));
      const themeChoice = new ThemeChoiceFake(theme);
      await openTasks(createAppClientsFake({ taskApi, clock, themeChoice }), '/tasks/a');
      const user = userEvent.setup();

      await user.press(await screen.findByRole('button', { name: /^Due, / }));
      const dialog = within(screen.getByLabelText('Choose the due date'));
      const clockButton = dialog.getByRole('button', { name: 'Open the clock' });
      const clearButton = dialog.getByRole('button', { name: 'Clear the time' });

      expect(clockButton.children[0]).toHaveStyle({
        backgroundColor: background,
        borderColor: border,
        borderWidth: 1,
      });
      expect(clearButton.children[0]).not.toHaveStyle({ backgroundColor: background });
      expect(clearButton.children[0]).not.toHaveStyle({ borderWidth: 1 });
    }
  );
});
