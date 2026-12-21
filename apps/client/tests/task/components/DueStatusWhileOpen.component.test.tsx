import { act, screen, within } from '@testing-library/react-native';

import { ClockClient } from '../../../src/clock/api/clock.client';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

afterEach(() => {
  jest.useRealTimers();
});

describe('due statuses while the task list stays open', () => {
  it('turns a task due today at 10:00 overdue once the open list passes 10:00 in New York', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-18T14:58:30.000Z') });
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        title: 'Call the bank',
        groups: [],
        steps: [],
        due: { date: '2026-12-18', time: '10:00', isOptional: false },
        repeat: null,
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, clock: new ClockClient() }));

    const row = await screen.findByRole('link', { name: 'Call the bank' });
    expect(within(row).getByLabelText('Today 10:00')).toBeOnTheScreen();
    expect(row).not.toHaveStyle({ borderLeftColor: '#A8321F' });

    await act(() => jest.advanceTimersByTimeAsync(60_000));

    expect(within(row).getByLabelText('Today 10:00')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(30_000));

    expect(within(row).getByLabelText('Today 10:00, overdue')).toBeOnTheScreen();
    expect(within(row).getByText('Today 10:00')).toHaveStyle({ color: '#A8321F' });
    expect(row).toHaveStyle({ borderLeftWidth: 4, borderLeftColor: '#A8321F' });
  });

  it("shows tomorrow's task as due today and today's task with no due time as overdue once the open list passes the 4:00 day start", async () => {
    jest.useFakeTimers({ now: new Date('2026-12-19T04:30:00.000Z') });
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        title: 'Pay rent',
        groups: [],
        steps: [],
        due: { date: '2026-12-19', time: null, isOptional: false },
        repeat: null,
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        title: 'Water the plants',
        groups: [],
        steps: [],
        due: { date: '2026-12-18', time: null, isOptional: false },
        repeat: null,
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, clock: new ClockClient() }));

    const rent = await screen.findByRole('link', { name: 'Pay rent' });
    const plants = screen.getByRole('link', { name: 'Water the plants' });
    expect(within(rent).getByLabelText('Tomorrow')).toBeOnTheScreen();
    expect(within(plants).getByLabelText('Today')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(271 * 60_000));

    expect(within(rent).getByLabelText('Today')).toBeOnTheScreen();
    expect(rent).not.toHaveStyle({ borderLeftColor: '#A8321F' });
    expect(within(plants).getByLabelText('Fri, overdue')).toBeOnTheScreen();
    expect(plants).toHaveStyle({ borderLeftWidth: 4, borderLeftColor: '#A8321F' });
  });
});
