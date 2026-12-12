import { describe, expect, it } from 'vitest';

import { emptyRepeatDraft } from '../../src/task/repeat-draft.helpers';
import { hasTaskChanges } from '../../src/task-editor/task-changes.helpers';

describe('unsaved status changes', () => {
  it('finds a changed status', () => {
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Clean kitchen',
      steps: [
        {
          id,
          title: 'Dishes',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      { key: id, id, title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
    ];
    const due = { date: '', time: '' };

    expect(
      hasTaskChanges(task, {
        title: 'Clean kitchen',
        status: 'backlog',
        priority: 'none',
        notes: '',
        steps,
        due,
        repeat: emptyRepeatDraft,
      })
    ).toBe(true);
  });
});
