import { describe, expect, it } from 'vitest';

import { toRepeatDraft } from '../../src/task/repeat-draft.helpers';
import { parseTaskChanges, toTaskChangeErrors } from '../../src/task-editor/task-changes.helpers';

describe('repeat in the task editor', () => {
  it('saves the Weekly preset as weekly on the day of the due date', () => {
    const changes = parseTaskChanges({
      title: 'Take out recycling',
      status: 'ready',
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
      },
    });

    expect(changes.data?.repeat).toEqual({
      rule: { frequency: 'weekly', interval: 1, days: [] },
      basis: 'dueDate',
    });
  });

  it('saves a custom repeat every 7 days by completion date', () => {
    const changes = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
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
      },
    });

    expect(changes.data?.repeat).toEqual({
      rule: { frequency: 'daily', interval: 7 },
      basis: 'completionDate',
    });
  });

  it('saves chosen days in week order and the 2nd Tuesday of each month', () => {
    const weekly = parseTaskChanges({
      title: 'Push-ups',
      status: 'ready',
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
      },
    });
    const monthly = parseTaskChanges({
      title: 'Team meeting',
      status: 'ready',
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
      },
    });

    expect([weekly.data?.repeat?.rule, monthly.data?.repeat?.rule]).toEqual([
      { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
      { frequency: 'monthly', interval: 1, on: { position: 2, day: 'tuesday' } },
    ]);
  });

  it('asks for a due date for a repeat and a whole number for its interval', () => {
    const noDue = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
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
      },
    });
    const badInterval = parseTaskChanges({
      title: 'Water plants',
      status: 'ready',
      steps: [{ key: 'a', title: 'Water plants', estimateSeconds: 300, status: 'ready' }],
      due: { date: '2026-06-01', time: '' },
      repeat: {
        preset: 'custom',
        interval: '0',
        frequency: 'daily',
        days: [],
        monthlyOn: 'dueDay',
        position: 1,
        positionDay: 'monday',
        basis: 'dueDate',
      },
    });

    expect(toTaskChangeErrors(noDue.error?.issues ?? [])).toMatchObject({
      dueDateError: 'Enter a due date for this repeat.',
      repeatError: null,
    });
    expect(toTaskChangeErrors(badInterval.error?.issues ?? [])).toMatchObject({
      dueDateError: null,
      repeatError: 'Enter a number from 1 to 999.',
    });
  });

  it('shows a saved preset as that preset and any other rule as custom', () => {
    const drafts = [
      toRepeatDraft({
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'completionDate',
      }),
      toRepeatDraft({
        rule: { frequency: 'monthly', interval: 1, on: { position: -1, day: 'weekday' } },
        basis: 'dueDate',
      }),
      toRepeatDraft(null),
    ];

    expect(drafts).toEqual([
      {
        preset: 'weekly',
        interval: '1',
        frequency: 'weekly',
        days: [],
        monthlyOn: 'dueDay',
        position: 1,
        positionDay: 'monday',
        basis: 'completionDate',
      },
      {
        preset: 'custom',
        interval: '1',
        frequency: 'monthly',
        days: [],
        monthlyOn: 'position',
        position: -1,
        positionDay: 'weekday',
        basis: 'dueDate',
      },
      {
        preset: 'none',
        interval: '1',
        frequency: 'daily',
        days: [],
        monthlyOn: 'dueDay',
        position: 1,
        positionDay: 'monday',
        basis: 'dueDate',
      },
    ]);
  });
});
