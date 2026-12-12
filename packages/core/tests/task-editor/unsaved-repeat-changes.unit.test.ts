import { describe, expect, it } from 'vitest';

import { hasTaskChanges } from '../../src/task-editor/task-changes.helpers';

describe('unsaved repeat changes in the task editor', () => {
  it('finds no change when a custom interval was typed and the repeat set back to none', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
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
      priority: 'none' as const,
      notes: '',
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
        dates: '',
        ifMissed: 'stayOverdue' as const,
        ends: 'never' as const,
        endDate: '',
        endRepeats: '',
      },
    };

    expect(hasTaskChanges(task, draft)).toBe(false);
  });
});
