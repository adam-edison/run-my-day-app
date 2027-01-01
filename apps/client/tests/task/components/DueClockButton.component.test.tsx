import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { ThemeChoiceFake } from '../../_fakes/theme/theme-choice.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { toSavableTask } from '../../_fixtures/task/savable-task';
import { openTasks } from '../../_fixtures/task/task-routes';

const monday = '2026-12-21T15:00:00.000Z';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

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
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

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

  it('is faded and cannot be pressed when another device cancels the task while the Due page is open', async () => {
    const taskId = '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22';
    const server = new DeviceServerFake({ tasks: [toOneStepTask(taskId, 'Pay rent', 'ready')] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    expect(dialog.getByRole('button', { name: 'Open the clock' })).toBeEnabled();

    await server.taskApi.saveTask({ id: taskId, status: 'canceled', editEventId: null });
    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    const clockButton = dialog.getByRole('button', { name: 'Open the clock' });
    expect(clockButton).toBeDisabled();
    expect(clockButton).toHaveStyle({ opacity: 0.42 });
  });
});
