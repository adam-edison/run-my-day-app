import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('notes in the task editor machine', () => {
  it('saves typed notes after a pause, and undoes one burst of typing at once', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Fix sink',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: stepId,
          title: 'Fix sink',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const steps = [
      {
        key: stepId,
        title: 'Fix sink',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];
    const due = { date: '', time: '', isOptional: false };
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'notesChanged',
      draft: {
        title: 'Fix sink',
        status: 'ready' as const,
        priority: 'none' as const,
        categoryId: null,
        tagIds: [],
        notes: '- Wash',
        groups: [],
        steps,
        due,
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(500);
    actor.send({
      type: 'notesChanged',
      draft: {
        title: 'Fix sink',
        status: 'ready' as const,
        priority: 'none' as const,
        categoryId: null,
        tagIds: [],
        notes: '- Washer',
        groups: [],
        steps,
        due,
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(500);

    expect(taskApi.saveTask).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(500);

    expect(taskApi.saveTask).toHaveBeenCalledOnce();
    expect(vi.mocked(taskApi.saveTask).mock.calls[0]?.[0].notes).toBe('- Washer');

    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.notes).toBe('');
    expect(vi.mocked(taskApi.saveTask).mock.calls[1]?.[0].notes).toBe('');
    expect(toTaskEditorStatus(actor.getSnapshot())).toMatchObject({ canUndo: false });
  });

  it('shows the error for notes with a null character and does not save them', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Fix sink',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: stepId,
          title: 'Fix sink',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({
      type: 'notesChanged',
      draft: {
        title: 'Fix sink',
        status: 'ready' as const,
        priority: 'none' as const,
        categoryId: null,
        tagIds: [],
        notes: 'Buy a\0washer',
        groups: [],
        steps: [
          {
            key: stepId,
            title: 'Fix sink',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
        due: { date: '', time: '', isOptional: false },
        repeat: null,
      },
    });
    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().context.notesError).toBe(
      'Remove the unsupported character from the notes.'
    );
    expect(taskApi.saveTask).not.toHaveBeenCalled();
  });
});
