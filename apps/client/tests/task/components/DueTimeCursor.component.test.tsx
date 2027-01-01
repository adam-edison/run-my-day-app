import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { TextInput } from 'react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { toSavableTask } from '../../_fixtures/task/savable-task';
import { openTasks } from '../../_fixtures/task/task-routes';

const monday = '2026-12-21T15:00:00.000Z';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the cursor after the clear button of the time field', () => {
  it('puts the cursor in the Time field after the X on a wide screen', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus');
    const task = {
      ...toSavableTask('Submit form', 'ready'),
      due: { date: '2026-12-22', time: '17:00', isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    focus.mockClear();
    await user.press(screen.getByRole('button', { name: 'Clear the time' }));

    expect(focus.mock.contexts.map(field => field.props['aria-label'])).toEqual(['Time']);
  });

  it('leaves the cursor out of the Time field after the X on a phone', async () => {
    await withPhoneScreen(async () => {
      const focus = jest.spyOn(TextInput.prototype, 'focus');
      const task = {
        ...toSavableTask('Submit form', 'ready'),
        due: { date: '2026-12-22', time: '17:00', isOptional: false },
      };
      const taskApi = new TaskApiFake([task], monday);
      const clock = new ClockClientFake(new Date(monday));
      await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      await user.press(await screen.findByRole('button', { name: /^Due, / }));
      focus.mockClear();
      await user.press(screen.getByRole('button', { name: 'Clear the time' }));

      expect(screen.getByLabelText('Time')).toHaveDisplayValue('');
      expect(focus).not.toHaveBeenCalled();
    });
  });
});
