import { screen, within } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('short repeat rules in the task list', () => {
  it('gives each repeat rule its short text, and a one-time task no repeat', async () => {
    const steps = [
      {
        id: 's1',
        title: 'First step',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const never = { type: 'never' as const };
    const rows = [
      {
        title: 'Every 3 days',
        repeat: {
          type: 'dueDates' as const,
          rule: { frequency: 'daily' as const, interval: 3, skipWeekends: false },
          ends: never,
        },
      },
      {
        title: 'Weekly on Wednesday',
        repeat: {
          type: 'dueDates' as const,
          rule: { frequency: 'weekly' as const, interval: 1, days: ['wednesday' as const] },
          ends: { type: 'afterCount' as const, count: 3, completedCount: 0 },
        },
      },
      {
        title: 'Weekly on Monday and Thursday',
        repeat: {
          type: 'dueDates' as const,
          rule: {
            frequency: 'weekly' as const,
            interval: 1,
            days: ['monday' as const, 'thursday' as const],
          },
          ends: never,
        },
      },
      {
        title: 'Every 2 weeks',
        repeat: {
          type: 'dueDates' as const,
          rule: {
            frequency: 'weekly' as const,
            interval: 2,
            days: ['monday' as const, 'thursday' as const],
          },
          ends: never,
        },
      },
      {
        title: 'Monthly',
        repeat: {
          type: 'dueDates' as const,
          rule: {
            frequency: 'monthly' as const,
            interval: 1,
            on: { type: 'day' as const, day: 15 },
          },
          ends: never,
        },
      },
      {
        title: 'Yearly',
        repeat: {
          type: 'dueDates' as const,
          rule: { frequency: 'yearly' as const, interval: 1, month: 3, day: 9 },
          ends: never,
        },
      },
      {
        title: 'Every weekday',
        repeat: {
          type: 'dueDates' as const,
          rule: {
            frequency: 'weekly' as const,
            interval: 1,
            days: [
              'monday' as const,
              'tuesday' as const,
              'wednesday' as const,
              'thursday' as const,
              'friday' as const,
            ],
          },
          ends: never,
        },
      },
      {
        title: 'Daily, skipping weekends',
        repeat: {
          type: 'dueDates' as const,
          rule: { frequency: 'daily' as const, interval: 1, skipWeekends: true },
          ends: never,
        },
      },
      {
        title: 'Every day of the week',
        repeat: {
          type: 'dueDates' as const,
          rule: {
            frequency: 'weekly' as const,
            interval: 1,
            days: [
              'monday' as const,
              'tuesday' as const,
              'wednesday' as const,
              'thursday' as const,
              'friday' as const,
              'saturday' as const,
              'sunday' as const,
            ],
          },
          ends: never,
        },
      },
      {
        title: 'Every 2 months',
        repeat: {
          type: 'dueDates' as const,
          rule: { frequency: 'monthly' as const, interval: 2, on: { type: 'lastDay' as const } },
          ends: never,
        },
      },
      {
        title: 'Every 2 years',
        repeat: {
          type: 'dueDates' as const,
          rule: { frequency: 'yearly' as const, interval: 2, month: 3, day: 9 },
          ends: never,
        },
      },
      {
        title: 'After completion',
        repeat: {
          type: 'completionDate' as const,
          interval: 3,
          unit: 'weeks' as const,
          ends: never,
        },
      },
      {
        title: 'Specific dates',
        repeat: { type: 'specificDates' as const, dates: ['2026-12-21', '2026-12-30'] },
      },
      { title: 'One time', repeat: null },
    ];
    const taskApi = new TaskApiFake(
      rows.map(({ title, repeat }, index) => ({
        id: `task-${index}`,
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        title,
        groups: [],
        steps,
        due: { date: '2026-12-21', time: null },
        repeat,
      }))
    );
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));

    await openTasks(createAppClientsFake({ taskApi, clock }));

    await screen.findByRole('link', { name: 'One time' });
    const repeatNames = rows.map(({ title }) => {
      const row = screen.getByRole('link', { name: title });
      return within(row).queryByLabelText(/^Repeats /)?.props['aria-label'] ?? null;
    });
    expect(repeatNames).toEqual([
      'Repeats 3 days',
      'Repeats Wed',
      'Repeats Mon, Thu',
      'Repeats 2 wks',
      'Repeats monthly',
      'Repeats yearly',
      'Repeats weekdays',
      'Repeats weekdays',
      'Repeats daily',
      'Repeats 2 mos',
      'Repeats 2 yrs',
      'Repeats 3 wks after done',
      'Repeats dates',
      null,
    ]);
  });
});
