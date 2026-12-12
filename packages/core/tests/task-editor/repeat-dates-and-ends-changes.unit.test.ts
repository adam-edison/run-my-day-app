import { describe, expect, it } from 'vitest';

import { parseTaskChanges, toTaskChangeErrors } from '../../src/task-editor/task-changes.helpers';

describe('repeat dates and repeat ends in the task editor', () => {
  it('saves repeat dates in date order, each date once, with owe all', () => {
    const changes = parseTaskChanges({
      title: 'Pay quarterly tax estimate',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps: [
        { key: 'a', title: 'Pay quarterly tax estimate', estimateSeconds: 900, status: 'ready' },
      ],
      due: { date: '2026-04-15', time: '' },
      repeat: {
        preset: 'dates',
        interval: '1',
        frequency: 'daily',
        days: [],
        monthlyOn: 'dueDay',
        position: 1,
        positionDay: 'monday',
        basis: 'dueDate',
        dates: '2026-09-15, 2026-06-15,, 2026-04-15, 2026-06-15',
        ifMissed: 'oweAll',
        ends: 'never',
        endDate: '',
        endRepeats: '',
      },
    });

    expect(changes.data?.repeat).toEqual({
      type: 'dates',
      dates: ['2026-04-15', '2026-06-15', '2026-09-15'],
      ifMissed: 'oweAll',
    });
  });

  it('saves a repeat that ends after 10 repeats and one that ends on a date', () => {
    const afterRepeats = parseTaskChanges({
      title: 'Take the antibiotic',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps: [{ key: 'a', title: 'Take the antibiotic', estimateSeconds: 60, status: 'ready' }],
      due: { date: '2026-06-01', time: '' },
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
        ends: 'afterRepeats',
        endDate: '2026-06-30',
        endRepeats: ' 10 ',
      },
    });
    const onDate = parseTaskChanges({
      title: 'Physical therapy exercises',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps: [
        { key: 'a', title: 'Physical therapy exercises', estimateSeconds: 900, status: 'ready' },
      ],
      due: { date: '2026-06-01', time: '' },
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
        ends: 'onDate',
        endDate: '2026-06-30',
        endRepeats: '10',
      },
    });

    expect([afterRepeats.data?.repeat, onDate.data?.repeat]).toMatchObject([
      { ends: { type: 'afterRepeats', repeats: 10 } },
      { ends: { type: 'onDate', date: '2026-06-30' } },
    ]);
  });

  it('asks for a whole number of repeats next to the end, not next to the interval', () => {
    const changes = parseTaskChanges({
      title: 'Take the antibiotic',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps: [{ key: 'a', title: 'Take the antibiotic', estimateSeconds: 60, status: 'ready' }],
      due: { date: '2026-06-01', time: '' },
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
        ends: 'afterRepeats',
        endDate: '',
        endRepeats: 'ten',
      },
    });

    expect(toTaskChangeErrors(changes.error?.issues ?? [])).toMatchObject({
      repeatError: null,
      repeatEndsError: 'Enter a whole number, such as 10.',
    });
  });
});
