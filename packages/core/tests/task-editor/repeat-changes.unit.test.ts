import { describe, expect, it } from 'vitest';

import { parseTaskChanges, toTaskChangeErrors } from '../../src/task-editor/task-changes.helpers';

describe('repeat in the task editor', () => {
  it('saves the Weekly preset as weekly on the day of the due date', () => {
    const changes = parseTaskChanges({
      title: 'Take out recycling',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps: [{ key: 'a', title: 'Take out recycling', estimateSeconds: 300, status: 'ready' }],
      due: { date: '2026-12-15', time: '' },
      repeat: {
        preset: 'weekly',
        interval: '1',
        frequency: 'daily',
        days: [],
        monthlyOn: 'dueDay',
        position: 1,
        positionDay: 'monday',
        basis: 'dueDate',
        dates: '',
        ifMissed: 'stayOverdue',
        ends: 'never',
        endDate: '',
        endRepeats: '',
      },
    });

    expect(changes.data?.repeat).toEqual({
      type: 'rule' as const,
      rule: { frequency: 'weekly', interval: 1, days: [] },
      basis: 'dueDate',
      ifMissed: 'stayOverdue',
      ends: { type: 'never' },
    });
  });

  it('saves a custom repeat every 7 days by completion date', () => {
    const changes = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps: [{ key: 'a', title: 'Water plants', estimateSeconds: 300, status: 'ready' }],
      due: { date: '2026-06-01', time: '' },
      repeat: {
        preset: 'custom',
        interval: ' 7 ',
        frequency: 'daily',
        days: ['friday'],
        monthlyOn: 'position',
        position: 2,
        positionDay: 'tuesday',
        basis: 'completionDate',
        dates: '',
        ifMissed: 'stayOverdue',
        ends: 'never',
        endDate: '',
        endRepeats: '',
      },
    });

    expect(changes.data?.repeat).toEqual({
      type: 'rule' as const,
      rule: { frequency: 'daily', interval: 7 },
      basis: 'completionDate',
      ifMissed: 'stayOverdue',
      ends: { type: 'never' },
    });
  });

  it('saves chosen days in week order and the 2nd Tuesday of each month', () => {
    const weekly = parseTaskChanges({
      title: 'Push-ups',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps: [{ key: 'a', title: 'Push-ups', estimateSeconds: 300, status: 'ready' }],
      due: { date: '2026-06-01', time: '' },
      repeat: {
        preset: 'custom',
        interval: '1',
        frequency: 'weekly',
        days: ['friday', 'monday', 'wednesday'],
        monthlyOn: 'dueDay',
        position: 1,
        positionDay: 'monday',
        basis: 'dueDate',
        dates: '',
        ifMissed: 'stayOverdue',
        ends: 'never',
        endDate: '',
        endRepeats: '',
      },
    });
    const monthly = parseTaskChanges({
      title: 'Team meeting',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps: [{ key: 'a', title: 'Team meeting', estimateSeconds: 300, status: 'ready' }],
      due: { date: '2026-06-09', time: '' },
      repeat: {
        preset: 'custom',
        interval: '1',
        frequency: 'monthly',
        days: [],
        monthlyOn: 'position',
        position: 2,
        positionDay: 'tuesday',
        basis: 'dueDate',
        dates: '',
        ifMissed: 'stayOverdue',
        ends: 'never',
        endDate: '',
        endRepeats: '',
      },
    });

    expect([weekly.data?.repeat, monthly.data?.repeat]).toMatchObject([
      { rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] } },
      { rule: { frequency: 'monthly', interval: 1, on: { position: 2, day: 'tuesday' } } },
    ]);
  });

  it('asks for a due date for a repeat and a whole number for its interval', () => {
    const noDue = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps: [{ key: 'a', title: 'Water plants', estimateSeconds: 300, status: 'ready' }],
      due: { date: '', time: '' },
      repeat: {
        preset: 'daily',
        interval: '1',
        frequency: 'daily',
        days: [],
        monthlyOn: 'dueDay',
        position: 1,
        positionDay: 'monday',
        basis: 'dueDate',
        dates: '',
        ifMissed: 'stayOverdue',
        ends: 'never',
        endDate: '',
        endRepeats: '',
      },
    });
    const badInterval = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps: [{ key: 'a', title: 'Water plants', estimateSeconds: 300, status: 'ready' }],
      due: { date: '2026-06-01', time: '' },
      repeat: {
        preset: 'custom',
        interval: '1.5',
        frequency: 'daily',
        days: [],
        monthlyOn: 'dueDay',
        position: 1,
        positionDay: 'monday',
        basis: 'dueDate',
        dates: '',
        ifMissed: 'stayOverdue',
        ends: 'never',
        endDate: '',
        endRepeats: '',
      },
    });

    expect(toTaskChangeErrors(noDue.error?.issues ?? [])).toMatchObject({
      dueDateError: 'Enter a due date for this repeat.',
      repeatError: null,
    });
    expect(toTaskChangeErrors(badInterval.error?.issues ?? [])).toMatchObject({
      dueDateError: null,
      repeatError: 'Enter a whole number, such as 7.',
    });
  });
});
