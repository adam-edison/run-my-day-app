import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type TaskEditorApiInterface, toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('archiving in the task editor machine', () => {
  it('asks to confirm, archives "Pay rent" as a status change, stays open, and undoes the archive', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const saveTask = vi
      .fn<TaskEditorApiInterface['saveTask']>()
      .mockImplementation(async request => ({
        type: 'saved',
        savedTask: { task: { ...task, status: request.status ?? task.status }, editEventId: null },
      }));
    const { actor } = await startReadyEditor({ task, saveTask });

    actor.send({ type: 'archiveRequested' });
    const confirming = toTaskEditorStatus(actor.getSnapshot()).phase;
    actor.send({ type: 'archiveConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const archived = toTaskEditorStatus(actor.getSnapshot());
    const archivedStatus = actor.getSnapshot().context.draft.status;
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);

    expect(confirming).toBe('confirmingArchive');
    expect([archived.phase, archived.canUndo, archivedStatus]).toEqual(['ready', true, 'archived']);
    expect(actor.getSnapshot().status).toBe('active');
    expect(actor.getSnapshot().context.draft.status).toBe('ready');
    expect(saveTask.mock.calls.map(([request]) => request.status)).toEqual(['archived', 'ready']);
  });

  it('keeps "Pay rent" Ready and saves nothing when the archive is canceled', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const { actor, taskApi } = await startReadyEditor({ task });

    actor.send({ type: 'archiveRequested' });
    actor.send({ type: 'archiveCanceled' });
    await vi.advanceTimersByTimeAsync(2000);

    expect(toTaskEditorStatus(actor.getSnapshot()).phase).toBe('ready');
    expect(actor.getSnapshot().context.draft.status).toBe('ready');
    expect(taskApi.saveTask).not.toHaveBeenCalled();
  });
});
