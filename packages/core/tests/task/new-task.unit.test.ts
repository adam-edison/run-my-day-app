import { describe, expect, it } from 'vitest';

import { createTaskRequestSchema } from '../../src/task/task-create.domain';

const weeklyRepeat = {
  type: 'dueDates',
  ifMissed: 'oweAll',
  rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
  ends: { type: 'never' },
};

describe('a new task request', () => {
  it('makes a Ready task with no priority, due date, or repeat from a title alone', () => {
    expect(createTaskRequestSchema.parse({ title: ' Pay rent ' })).toEqual({
      title: 'Pay rent',
      status: 'ready',
      priority: 'none',
      due: null,
      repeat: null,
    });
  });

  it('keeps a Started status, a high priority, a due date, and a repeat chosen for the new task', () => {
    const request = createTaskRequestSchema.parse({
      title: 'Confirm catering',
      status: 'started',
      priority: 'high',
      due: { date: '2026-12-18', time: '12:00', isOptional: false },
      repeat: weeklyRepeat,
    });

    expect(request).toEqual({
      title: 'Confirm catering',
      status: 'started',
      priority: 'high',
      due: { date: '2026-12-18', time: '12:00', isOptional: false },
      repeat: weeklyRepeat,
    });
  });

  it('refuses a Done status for a new task', () => {
    const result = createTaskRequestSchema.safeParse({ title: 'Pay rent', status: 'done' });

    expect(result.success).toBe(false);
  });

  it('refuses a repeat without a due date', () => {
    const result = createTaskRequestSchema.safeParse({
      title: 'Take out recycling',
      due: null,
      repeat: weeklyRepeat,
    });

    expect(result.error?.issues.map(issue => issue.message)).toEqual([
      'Enter a due date for this repeat.',
    ]);
  });
});
