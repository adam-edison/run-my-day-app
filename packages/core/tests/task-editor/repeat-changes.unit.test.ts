import { describe, expect, it } from 'vitest';

import {
  hasTaskChanges,
  parseTaskChanges,
  toTaskChangeErrors,
} from '../../src/task-editor/task-changes.helpers';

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
        interval: '1.5',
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
      repeatError: 'Enter a whole number, such as 7.',
    });
  });

  it('finds no change when a custom interval was typed and the repeat set back to none', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Water plants',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water plants',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const draft = {
      title: 'Water plants',
      status: 'ready' as const,
      steps: [
        {
          key: 'a',
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water plants',
          estimateSeconds: 300,
          status: 'ready' as const,
        },
      ],
      due: { date: '', time: '' },
      repeat: {
        preset: 'none' as const,
        interval: '3',
        frequency: 'weekly' as const,
        days: [],
        monthlyOn: 'dueDay' as const,
        position: 1 as const,
        positionDay: 'monday' as const,
        basis: 'dueDate' as const,
      },
    };

    expect(hasTaskChanges(task, draft)).toBe(false);
  });
});
