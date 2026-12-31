import { describe, expect, it } from 'vitest';

import {
  onRule,
  readDates,
  readWeek,
  toPlanInput,
  toPlanTask,
} from '../_fixtures/task-view-plan/plan-tasks';

const inTokyo = { time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false };

describe('the days of a task whose due time has its own time zone', () => {
  it('are the days in the time zone in your settings', () => {
    const everyThursday = onRule({ frequency: 'weekly', interval: 1, days: ['thursday'] });
    const due = { ...inTokyo, date: '2026-12-24' };
    const call = toPlanTask(['Call Tokyo office', 5, null], everyThursday, { due });

    expect(readDates(toPlanInput([call]))).toEqual([
      '2026-12-23',
      '2026-12-30',
      '2027-01-06',
      '2027-01-13',
      '2027-01-20',
    ]);
  });

  it('count from your day when the task repeats by completion date', () => {
    const repeat = {
      type: 'completionDate',
      interval: 7,
      unit: 'days',
      ends: { type: 'never' },
    } as const;
    const due = { ...inTokyo, date: '2026-12-23' };
    const water = toPlanTask(['Water the plants', 5, null], repeat, { due });
    const input = toPlanInput([water], { now: '2026-12-22T15:00:00.000Z' });

    expect(readDates(input).slice(0, 3)).toEqual(['2026-12-22', '2026-12-29', '2027-01-05']);
  });

  it('differ between two tasks with the same date and time in different time zones', () => {
    const due = { ...inTokyo, date: '2026-12-25' };
    const tokyo = toPlanTask(['Tokyo', 5, null], null, { due });
    const losAngeles = toPlanTask(['Los Angeles', 5, null], null, {
      due: { ...due, timeZone: 'America/Los_Angeles' },
    });

    expect(readWeek(toPlanInput([tokyo, losAngeles])).slice(0, 3)).toEqual([
      'Today 23 |  | no time',
      'Thu 24 | Tokyo | 5 min',
      'Fri 25 | Los Angeles | 5 min',
    ]);
  });
});
