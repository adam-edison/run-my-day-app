import { describe, expect, it } from 'vitest';

import { toTaskListItems } from '../../src/task-screen/task-list-items.helpers';

describe('task list due status on a device time zone outside the list', () => {
  it('counts Etc/GMT+11 as 11 hours behind UTC, so "due Thu" is due today at 10:00 UTC Friday', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      title: 'Pay rent',
      groups: [],
      steps: [],
      due: { date: '2026-12-17', time: null, isOptional: false },
      repeat: null,
      notes: '',
    };

    const items = toTaskListItems({
      tasks: [task],
      skippedTasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'Etc/GMT+11',
      now: '2026-12-18T10:00:00.000Z',
    });

    expect(items.map(item => item.dueStatus)).toEqual(['dueToday']);
  });

  it('counts Etc/Unknown as UTC, so "due Thu" is overdue at 6:00 UTC Friday', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      title: 'Pay rent',
      groups: [],
      steps: [],
      due: { date: '2026-12-17', time: null, isOptional: false },
      repeat: null,
      notes: '',
    };

    const items = toTaskListItems({
      tasks: [task],
      skippedTasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'Etc/Unknown',
      now: '2026-12-18T06:00:00.000Z',
    });

    expect(items.map(item => item.dueStatus)).toEqual(['overdue']);
  });

  it('counts Etc/GMT-14 as 14 hours ahead of UTC, so "due Fri 09:00" is due today at 16:00 UTC Thursday', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      title: 'Pay rent',
      groups: [],
      steps: [],
      due: { date: '2026-12-18', time: '09:00', isOptional: false },
      repeat: null,
      notes: '',
    };

    const items = toTaskListItems({
      tasks: [task],
      skippedTasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'Etc/GMT-14',
      now: '2026-12-17T16:00:00.000Z',
    });

    expect(items.map(item => item.dueStatus)).toEqual(['dueToday']);
  });
});
