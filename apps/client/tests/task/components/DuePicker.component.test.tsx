import { userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the date picker in the task editor', () => {
  it('sets the due date with Today, Tomorrow, Next week, and Next month on Thursday December 17', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    await user.press(screen.getByRole('button', { name: 'Tomorrow' }));
    expect(screen.getByLabelText('Due date')).toHaveDisplayValue('2026-12-18');
    await user.press(screen.getByRole('button', { name: 'Next week' }));
    expect(screen.getByLabelText('Due date')).toHaveDisplayValue('2026-12-24');
    await user.press(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByLabelText('Due date')).toHaveDisplayValue('2027-01-17');
    await user.press(screen.getByRole('button', { name: 'Today' }));

    expect(screen.getByLabelText('Due date')).toHaveDisplayValue('2026-12-17');
  });

  it('shows Today, Tomorrow, Next week, Next month, and Skip the occurrence as text under their icons', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-14', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
        ends: { type: 'never' as const },
      },
      title: 'Take out recycling',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take out recycling',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    const shortcuts = screen.getByLabelText('Date shortcuts');

    for (const name of ['Today', 'Tomorrow', 'Next week', 'Next month', 'Skip the occurrence']) {
      expect(within(shortcuts).getByText(name)).toBeOnTheScreen();
    }
  });

  it('shows March 2027 on the calendar after March 5, 2027 is typed while the picker is open', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    expect(screen.getByText('December 2026')).toBeOnTheScreen();
    await user.clear(screen.getByLabelText('Due date'));
    await user.type(screen.getByLabelText('Due date'), '2027-03-05');

    expect(screen.getByText('March 2027')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'March 5, 2027' })).toHaveProp('aria-pressed', true);
  });

  it('saves December 22 as the due date when that day is pressed on the calendar', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    const calendar = screen.getByLabelText('Calendar');
    await user.press(within(calendar).getByRole('button', { name: 'December 22, 2026' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByLabelText('Due date')).toHaveDisplayValue('2026-12-22');
    expect(taskApi.tasks.map(saved => saved.due)).toEqual([{ date: '2026-12-22', time: null }]);
  });

  it('saves 17:30 as the due time when it is chosen from the due times', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the time list' }));
    await user.press(screen.getByRole('radio', { name: '17:30' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByLabelText('Due time')).toHaveDisplayValue('17:30');
    expect(screen.queryByRole('radio', { name: '18:00' })).not.toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.due)).toEqual([{ date: '2026-12-15', time: '17:30' }]);
  });

  it('closes the date picker with its close button and keeps the due date field', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-14', time: null },
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    await user.press(screen.getByRole('button', { name: 'Close the date picker' }));

    expect(screen.queryByRole('button', { name: 'Tomorrow' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeOnTheScreen();
    expect(screen.getByLabelText('Due date')).toHaveDisplayValue('2026-12-14');
  });
});
