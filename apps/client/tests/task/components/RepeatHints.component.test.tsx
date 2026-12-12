import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('repeat explanations in the task editor', () => {
  it('explains the Repeats and Repeat by settings next to them', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: {
        type: 'rule' as const,
        rule: { frequency: 'daily' as const, interval: 1 },
        basis: 'dueDate' as const,
        ifMissed: 'stayOverdue' as const,
        ends: { type: 'never' as const },
      },
      title: 'Water plants',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water plants',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');

    expect(
      await screen.findByText('Each time you complete the task, its due date moves forward.')
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        'By due date keeps the rhythm: a late finish shortens the gap before the next one. ' +
          'By completion date keeps the gap: a late finish moves everything later.'
      )
    ).toBeOnTheScreen();
  });

  it('explains the If missed and Ends settings next to them', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      notes: '',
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
});
