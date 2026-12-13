import { userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('calendar months in the date picker', () => {
  it('returns from March 2027 to this month, December 2026, with Show this month', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2027-03-05', time: null },
      repeat: null,
      title: 'Renew passport',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Renew passport',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    expect(screen.getByText('March 2027')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Show this month' }));

    expect(screen.getByText('December 2026')).toBeOnTheScreen();
  });

  it('opens the specific dates calendar on this month for a task without a due date', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Visit the dentist',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Visit the dentist',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    await user.press(screen.getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.press(screen.getByRole('button', { name: 'Repeat by, By due dates' }));
    await user.press(screen.getByRole('radio', { name: 'By specific dates' }));

    const specificDates = screen.getByLabelText('Specific dates');
    expect(within(specificDates).getByText('December 2026')).toBeOnTheScreen();
  });

  it('explains a month without the day only for On the 31st, not for On the last day', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-31', time: null },
      repeat: null,
      title: 'Send invoice',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Send invoice',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup();
    const hint = 'A month without this day, such as the 31st in April, is skipped.';

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    await user.press(screen.getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.press(screen.getByRole('button', { name: 'Unit, Day' }));
    await user.press(screen.getByRole('radio', { name: 'Month' }));
    expect(screen.getByText(hint)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'On, On the 31st' }));
    await user.press(screen.getByRole('radio', { name: 'On the last day' }));

    expect(screen.queryByText(hint)).not.toBeOnTheScreen();
  });
});
