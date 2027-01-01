import { describe, expect, it } from 'vitest';

import { toTaskListItems } from '../../src/task-screen/task-list-items.helpers';

describe('due times with a time zone in task list items', () => {
  it('shows a due time in New York by the date and time in London', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      title: 'Call the New York office',
      steps: [],
      groups: [],
      repeat: null,
    };
    const timeZone = 'America/New_York';
    const morning = { date: '2026-12-22', time: '09:00', timeZone, isOptional: false };
    const evening = { date: '2026-12-22', time: '23:30', timeZone, isOptional: false };

    const items = toTaskListItems({
      tasks: [
        { ...task, due: morning },
        { ...task, due: evening },
      ],
      skippedTasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'Europe/London',
      now: '2026-12-22T12:00:00.000Z',
    });

    expect(items.map(({ dueText }) => dueText)).toEqual(['Today 14:00', 'Tomorrow 04:30']);
  });
});
