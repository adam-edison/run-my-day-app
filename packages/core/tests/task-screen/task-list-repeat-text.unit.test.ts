import { describe, expect, it } from 'vitest';

import { toTaskListItems } from '../../src/task-screen/task-list-items.helpers';

describe('repeat text in task list items', () => {
  it('gives each repeat a short rule with its days, without how it ends, and a one-time task none', () => {
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'First step',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];
    const repeats = [
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'onDate' as const, date: '2026-12-20' },
      },
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 3, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['wednesday' as const] },
        ends: { type: 'afterCount' as const, count: 3, completedCount: 0 },
      },
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: {
          frequency: 'weekly' as const,
          interval: 1,
          days: ['monday' as const, 'thursday' as const],
        },
        ends: { type: 'never' as const },
      },
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: {
          frequency: 'weekly' as const,
          interval: 2,
          days: ['monday' as const, 'thursday' as const],
        },
        ends: { type: 'never' as const },
      },
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'monthly' as const, interval: 1, on: { type: 'day' as const, day: 15 } },
        ends: { type: 'never' as const },
      },
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'yearly' as const, interval: 1, month: 3, day: 9 },
        ends: { type: 'never' as const },
      },
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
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
        ends: { type: 'never' as const },
      },
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: true },
        ends: { type: 'never' as const },
      },
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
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
        ends: { type: 'never' as const },
      },
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: {
          frequency: 'monthly' as const,
          interval: 2,
          on: { type: 'lastDay' as const },
        },
        ends: { type: 'never' as const },
      },
      {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'yearly' as const, interval: 2, month: 3, day: 9 },
        ends: { type: 'never' as const },
      },
      {
        type: 'completionDate' as const,
        interval: 3,
        unit: 'weeks' as const,
        ends: { type: 'afterCount' as const, count: 2, completedCount: 0 },
      },
      {
        type: 'specificDates' as const,
        dates: ['2026-12-16', '2026-12-30'],
      },
      null,
    ];
    const tasks = repeats.map((repeat, index) => ({
      id: `5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c${String(index).padStart(2, '0')}`,
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      title: 'Water plants',
      steps,
      due: { date: '2026-12-16', time: null, isOptional: false },
      repeat,
    }));

    const items = toTaskListItems({
      tasks,
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-14T15:00:00.000Z',
    });

    expect(items.map(item => item.repeatText)).toEqual([
      'daily',
      'every 3 days',
      'Wed',
      'Mon, Thu',
      'every 2 wks, Mon, Thu',
      'monthly, 15th',
      'yearly, Mar 9',
      'weekdays',
      'weekdays',
      'daily',
      'every 2 mos, last day',
      'every 2 yrs, Mar 9',
      '3 wks after done',
      'on 2 dates',
      null,
    ]);
  });
});
