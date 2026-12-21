import { screen, within } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('due dates in the task list', () => {
  it('leads with the due date in the accent color, marks an overdue task in red with a red edge, and shows no date on a task without one', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        title: 'Submit form',
        groups: [],
        steps: [
          {
            id: 's1',
            title: 'Submit form',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
        due: { date: '2026-12-18', time: '02:00', isOptional: false },
        repeat: null,
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        title: 'Pay rent',
        groups: [],
        steps: [
          {
            id: 's2',
            title: 'Pay rent',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
        due: { date: '2026-12-16', time: null, isOptional: false },
        repeat: null,
      },
      {
        id: 'c',
        createdAt: '2026-12-10T12:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        title: 'Call the dentist',
        groups: [],
        steps: [
          {
            id: 's3',
            title: 'Call the dentist',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
        due: null,
        repeat: null,
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-18T06:00:00.000Z'));
    const clients = createAppClientsFake({ taskApi, clock });

    await openTasks(clients);

    const dueTodayRow = await screen.findByRole('link', { name: 'Submit form' });
    expect(within(dueTodayRow).getByLabelText('Today 02:00')).toBeOnTheScreen();
    expect(within(dueTodayRow).getByText('Today 02:00')).toHaveStyle({ color: '#875100' });
    expect(dueTodayRow).not.toHaveStyle({ borderLeftColor: '#A8321F' });

    const overdueRow = screen.getByRole('link', { name: 'Pay rent' });
    expect(within(overdueRow).getByLabelText('Wed, overdue')).toBeOnTheScreen();
    expect(within(overdueRow).getByText('Wed')).toHaveStyle({ color: '#A8321F' });
    expect(overdueRow).toHaveStyle({ borderLeftWidth: 4, borderLeftColor: '#A8321F' });
    expect(within(overdueRow).queryByText('overdue')).toBeNull();

    const undatedRow = screen.getByRole('link', { name: 'Call the dentist' });
    expect(
      within(undatedRow).queryByText(/^(Today|Tomorrow|Mon|Tue|Wed|Thu|Fri|Sat|Sun|Dec)/)
    ).toBeNull();
  });

  it('uses the saved day start in place of 4:00 to decide which tasks are due today', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        title: 'Pay rent',
        groups: [],
        steps: [
          {
            id: 's1',
            title: 'Pay rent',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
        due: { date: '2026-12-17', time: null, isOptional: false },
        repeat: null,
      },
    ]);
    const dayAndTimeApi = new DayAndTimeApiFake([
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '00:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-18T06:00:00.000Z'));

    await openTasks(createAppClientsFake({ taskApi, dayAndTimeApi, clock }));

    expect(await screen.findByLabelText('Thu, overdue')).toBeOnTheScreen();
  });
});
