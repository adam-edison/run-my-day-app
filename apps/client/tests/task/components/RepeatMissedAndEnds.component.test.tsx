import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('repeat dates, if missed, and ends in the task editor', () => {
  it('explains the If missed and Ends settings next to them', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      due: { date: '2026-12-14', time: null },
      repeat: {
        type: 'rule' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: [] },
        basis: 'dueDate' as const,
        ifMissed: 'stayOverdue' as const,
        ends: { type: 'never' as const },
      },
      title: 'Push-ups',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Push-ups',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');

    expect(
      await screen.findByText(
        'When you finish late, ' +
          'stay overdue moves the due date to the next repeat date after today. ' +
          'Owe all moves it to the next repeat date after the old due date, ' +
          'so every missed date is owed. ' +
          'Move on never makes the task overdue: when your day ends without a completion, ' +
          'the due date moves to the next repeat date.'
      )
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        'After the end, completing the task leaves it Done. ' +
          'Repeats left counts down by one each time the due date moves.'
      )
    ).toBeOnTheScreen();
  });

  it('hides If missed for a repeat by completion date', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      due: { date: '2026-12-14', time: null },
      repeat: {
        type: 'rule' as const,
        rule: { frequency: 'weekly' as const, interval: 6, days: [] },
        basis: 'completionDate' as const,
        ifMissed: 'stayOverdue' as const,
        ends: { type: 'never' as const },
      },
      title: 'Haircut',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Haircut',
          estimateSeconds: 1800,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');

    expect(await screen.findByRole('button', { name: 'Ends, Never' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'If missed, Stay overdue' })).toBeNull();
  });

  it('saves repeat dates with owe all and shows them as set dates in the list', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      due: { date: '2027-03-03', time: null },
      repeat: null,
      title: 'Renew parking permit',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Renew parking permit',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Repeats, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'On set dates' }));
    await user.type(screen.getByLabelText('Repeat dates'), '2027-06-02, 2027-03-03, 2027-04-19');
    await user.press(screen.getByRole('button', { name: 'If missed, Stay overdue' }));
    await user.press(screen.getByRole('radio', { name: 'Owe all' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByLabelText('Repeats On 3 set dates')).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      { type: 'dates', dates: ['2027-03-03', '2027-04-19', '2027-06-02'], ifMissed: 'oweAll' },
    ]);
  });

  it('keeps typed repeats left and shows their error next to them', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      due: { date: '2026-12-14', time: null },
      repeat: null,
      title: 'Take the antibiotic',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take the antibiotic',
          estimateSeconds: 60,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Repeats, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Daily' }));
    await user.press(screen.getByRole('button', { name: 'Ends, Never' }));
    await user.press(screen.getByRole('radio', { name: 'After a number of repeats' }));
    await user.type(screen.getByLabelText('Repeats left'), '1000');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Enter a number from 1 to 999.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Repeats left')).toHaveDisplayValue('1000');
    expect(taskApi.savedRequests).toEqual([]);
  });
});
