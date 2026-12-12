import { describe, expect, it } from 'vitest';

import { emptyRepeatDraft } from '../../src/task/repeat-draft.helpers';
import { hasTaskChanges } from '../../src/task-editor/task-changes.helpers';

describe('unsaved task changes', () => {
  it('finds none when the title and steps match the saved task', () => {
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
        status: 'ready',
        priority: 'none',
        notes: '',
        steps,
        due,
        repeat: emptyRepeatDraft,
      })
    ).toBe(false);
  });

  it('finds a changed step estimate', () => {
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
      { key: id, id, title: 'Dishes', estimateSeconds: 300, status: 'ready' as const },
    ];
    const due = { date: '', time: '' };

    expect(
      hasTaskChanges(task, {
        title: 'Clean kitchen',
        status: 'ready',
        priority: 'none',
        notes: '',
        steps,
        due,
        repeat: emptyRepeatDraft,
      })
    ).toBe(true);
  });

  it('finds a changed title', () => {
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
        title: 'Clean the kitchen',
        status: 'ready',
        priority: 'none',
        notes: '',
        steps,
        due,
        repeat: emptyRepeatDraft,
      })
    ).toBe(true);
  });

  it('finds a due time added to a saved due date', () => {
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
      status: 'ready' as const,
      due: { date: '2026-12-18', time: null },
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id,
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      { key: id, id, title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    expect(
      hasTaskChanges(task, {
        title: 'Submit form',
        status: 'ready',
        priority: 'none',
        notes: '',
        steps,
        due: { date: '2026-12-18', time: '' },
        repeat: emptyRepeatDraft,
      })
    ).toBe(false);
    expect(
      hasTaskChanges(task, {
        title: 'Submit form',
        status: 'ready',
        priority: 'none',
        notes: '',
        steps,
        due: { date: '2026-12-18', time: '17:00' },
        repeat: emptyRepeatDraft,
      })
    ).toBe(true);
  });

  it('finds a changed priority', () => {
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Fix sink',
      steps: [
        {
          id,
          title: 'Fix sink',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      { key: id, id, title: 'Fix sink', estimateSeconds: 300, status: 'ready' as const },
    ];

    expect(
      hasTaskChanges(task, {
        title: 'Fix sink',
        status: 'ready',
        priority: 'urgent',
        notes: '',
        steps,
        due: { date: '', time: '' },
        repeat: emptyRepeatDraft,
      })
    ).toBe(true);
  });
});
