import { describe, expect, it } from 'vitest';

import { emptyNewTaskDraft } from '../../src/task/new-task.domain';
import { readNewTaskErrors, toCreateTaskRequest } from '../../src/task/task-save.helpers';

const weeklyRepeat = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'weekly' as const, interval: 1, days: ['friday' as const] },
  ends: { type: 'never' as const },
};

describe('a new task draft', () => {
  it('puts a blank title message under the title', () => {
    const draft = {
      title: '  ',
      status: 'ready' as const,
      priority: 'none' as const,
      categoryId: null,
      tagIds: [],
      due: { date: '', time: '', isOptional: false },
      repeat: null,
    };

    expect(readNewTaskErrors(draft)).toEqual({ titleError: 'Enter a title.', dueError: null });
  });

  it('puts a repeat without a due date message under the date', () => {
    const draft = {
      title: 'Take out recycling',
      status: 'ready' as const,
      priority: 'none' as const,
      categoryId: null,
      tagIds: [],
      due: { date: '', time: '', isOptional: false },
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
      status: 'started' as const,
      priority: 'low' as const,
      categoryId: null,
      tagIds: [],
      due: { date: '2026-12-18', time: '12:00', isOptional: false },
      repeat: null,
    };

    expect(toCreateTaskRequest(draft)).toEqual({
      title: 'Confirm catering',
      status: 'started',
      priority: 'low',
      categoryId: null,
      tagIds: [],
      due: { date: '2026-12-18', time: '12:00', isOptional: false },
      repeat: null,
    });
  });

  it('starts a quick-added task as Ready with no priority, due date, or repeat', () => {
    const draft = { ...emptyNewTaskDraft, title: 'Call the dentist' };

    expect(toCreateTaskRequest(draft)).toEqual({
      title: 'Call the dentist',
      status: 'ready',
      priority: 'none',
      categoryId: null,
      tagIds: [],
      due: null,
      repeat: null,
    });
  });
});
