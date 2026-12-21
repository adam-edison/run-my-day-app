import { describe, expect, it } from 'vitest';

import { isRepeatComingDue } from '../../src/task/repeat-coming-due.helpers';
import { updateTaskRequestSchema } from '../../src/task/task-request.domain';

describe('a repeat that can come due again', () => {
  it('refuses every 12 months on the 31st from April 30, and allows it from March 31', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: {
        frequency: 'monthly' as const,
        interval: 12,
        on: { type: 'day' as const, day: 31 },
      },
      ends: { type: 'never' as const },
    };

    expect(isRepeatComingDue({ due: { date: '2027-04-30' }, repeat })).toBe(false);
    expect(isRepeatComingDue({ due: { date: '2027-03-31' }, repeat })).toBe(true);
  });

  it('allows every month on the 31st from April 30, because May has a 31st', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'monthly' as const, interval: 1, on: { type: 'day' as const, day: 31 } },
      ends: { type: 'never' as const },
    };

    expect(isRepeatComingDue({ due: { date: '2027-04-30' }, repeat })).toBe(true);
  });

  it('refuses every 12 months on the 30th from February 10, because February never has a 30th', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: {
        frequency: 'monthly' as const,
        interval: 12,
        on: { type: 'day' as const, day: 30 },
      },
      ends: { type: 'never' as const },
    };

    expect(isRepeatComingDue({ due: { date: '2027-02-10' }, repeat })).toBe(false);
  });

  it('refuses February 29 every 4 years from 2029-03-01, and allows it every year', () => {
    const everyFourYears = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'yearly' as const, interval: 4, month: 2, day: 29 },
      ends: { type: 'never' as const },
    };
    const everyYear = {
      ...everyFourYears,
      rule: { ...everyFourYears.rule, interval: 1 },
    };

    expect(isRepeatComingDue({ due: { date: '2029-03-01' }, repeat: everyFourYears })).toBe(false);
    expect(isRepeatComingDue({ due: { date: '2028-03-01' }, repeat: everyFourYears })).toBe(true);
    expect(isRepeatComingDue({ due: { date: '2029-03-01' }, repeat: everyYear })).toBe(true);
  });

  it('refuses a task save whose repeat would never come due again, under the due date', () => {
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Pay rent',
      groups: [],
      steps: [{ title: 'Pay rent', estimateSeconds: 300, groupId: null }],
      due: { date: '2027-04-30', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'monthly', interval: 12, on: { type: 'day', day: 31 } },
        ends: { type: 'never' },
      },
    };

    const issues = updateTaskRequestSchema.safeParse(request).error?.issues ?? [];

    expect(issues.map(({ message, path }) => ({ message, path }))).toEqual([
      { message: 'This task would never come due again.', path: ['due', 'date'] },
    ]);
  });

  it('refuses a task save whose end date is before its due date, under the due date', () => {
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Water the garden',
      steps: [{ title: 'Water the garden', estimateSeconds: 300, groupId: null }],
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'onDate', date: '2026-12-13' },
      },
    };

    const issues = updateTaskRequestSchema.safeParse(request).error?.issues ?? [];

    expect(issues.map(({ message, path }) => ({ message, path }))).toEqual([
      { message: 'Choose an end date after the due date.', path: ['due', 'date'] },
    ]);
  });
});
