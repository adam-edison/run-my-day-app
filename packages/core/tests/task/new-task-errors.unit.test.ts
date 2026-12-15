import { describe, expect, it } from 'vitest';

import { readNewTaskErrors, toCreateTaskRequest } from '../../src/task/task-save.helpers';

const weeklyRepeat = {
  type: 'dueDates' as const,
  rule: { frequency: 'weekly' as const, interval: 1, days: ['friday' as const] },
  ends: { type: 'never' as const },
};

describe('a new task draft', () => {
  it('puts a blank title message under the title', () => {
    const draft = {
      title: '  ',
      status: 'inbox' as const,
      priority: 'none' as const,
      due: { date: '', time: '' },
      repeat: null,
    };

    expect(readNewTaskErrors(draft)).toEqual({ titleError: 'Enter a title.', dueError: null });
  });

  it('puts a repeat without a due date message under the date', () => {
    const draft = {
      title: 'Take out recycling',
      status: 'inbox' as const,
      priority: 'none' as const,
      due: { date: '', time: '' },
      repeat: weeklyRepeat,
    };

    expect(readNewTaskErrors(draft)).toEqual({
      titleError: null,
      dueError: 'Enter a due date for this repeat.',
    });
  });

  it('turns a chosen status, priority, and typed date and time into a create request', () => {
    const draft = {
      title: ' Confirm catering ',
      status: 'backlog' as const,
      priority: 'low' as const,
      due: { date: '2026-12-18', time: '12:00' },
      repeat: null,
    };

    expect(toCreateTaskRequest(draft)).toEqual({
      title: 'Confirm catering',
      status: 'backlog',
      priority: 'low',
      due: { date: '2026-12-18', time: '12:00' },
      repeat: null,
    });
  });
});
