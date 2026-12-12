import { screen } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('due dates in the task list', () => {
  it('marks a task due today and an overdue task, and shows no due date on a task without one', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        notes: '',
        priority: 'none' as const,
        status: 'ready' as const,
        title: 'Submit form',
        steps: [
          {
            id: 's1',
            title: 'Submit form',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
        due: { date: '2026-12-18', time: '02:00' },
        repeat: null,
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        notes: '',
        priority: 'none' as const,
        status: 'ready' as const,
        title: 'Pay rent',
        steps: [
          {
            id: 's2',
            title: 'Pay rent',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
        due: { date: '2026-12-16', time: null },
        repeat: null,
      },
      {
        id: 'c',
        createdAt: '2026-12-10T12:00:00.000Z',
        notes: '',
        priority: 'none' as const,
        status: 'ready' as const,
        title: 'Call the dentist',
        steps: [
          {
            id: 's3',
            title: 'Call the dentist',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
        due: null,
        repeat: null,
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-18T06:00:00.000Z'));
    const clients = createAppClientsFake({ taskApi, clock });

    await openTasks(clients);

    expect(await screen.findByRole('link', { name: 'Call the dentist' })).toBeOnTheScreen();
    const dueLabels = screen.getAllByText(/^(due|overdue)/).map(label => label.props.children);
    expect(dueLabels).toEqual(['due today 02:00', 'overdue', 'due 16 Dec']);
  });

  it('uses the saved day start in place of 4:00 to decide which tasks are due today', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        notes: '',
        priority: 'none' as const,
        status: 'ready' as const,
        title: 'Pay rent',
        steps: [
          {
            id: 's1',
            title: 'Pay rent',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
        due: { date: '2026-12-17', time: null },
        repeat: null,
      },
    ]);
    const dayAndTimeApi = new DayAndTimeApiFake([
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '00:00',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-18T06:00:00.000Z'));

    await openTasks(createAppClientsFake({ taskApi, dayAndTimeApi, clock }));

    expect(await screen.findByText('overdue')).toBeOnTheScreen();
  });
});
