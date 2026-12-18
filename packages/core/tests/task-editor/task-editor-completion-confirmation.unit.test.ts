import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import { toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the completion confirmation of a recurring task in the task editor machine', () => {
  it('shows the completed due date for a second, then the next due date, after completing the task', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      priority: 'none' as const,
      notes: '',
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['friday' as const] },
        ends: { type: 'never' as const },
      },
      title: 'Water plants',
      status: 'ready' as const,
      groups: [],
      due: { date: '2026-12-18', time: null },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fill the can',
          estimateSeconds: 120,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const restartedTask = { ...task, due: { date: '2026-12-25', time: null } };
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: restartedTask });
    const { actor } = await startReadyEditor({ task, completeTask });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('moving');
    expect(actor.getSnapshot().context.completedDue).toEqual({ date: '2026-12-18', time: null });
    expect(actor.getSnapshot().context.draft.due).toEqual({ date: '2026-12-25', time: '' });

    await vi.advanceTimersByTimeAsync(999);

    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('moving');

    await vi.advanceTimersByTimeAsync(1);

    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('moved');
  });

  it('shows the confirmation when marking the last step done completes the task', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      priority: 'none' as const,
      notes: '',
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      title: 'Water plants',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: '09:30' },
      groups: [],
      steps: [
        {
          id: stepId,
          title: 'Fill the can',
          estimateSeconds: 120,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const restartedTask = { ...task, due: { date: '2026-12-16', time: '09:30' } };
    const markStepDone = vi
      .fn<TaskEditorApiInterface['markStepDone']>()
      .mockResolvedValue({ type: 'markedDone', task: restartedTask });
    const { actor } = await startReadyEditor({ task, markStepDone });

    actor.send({ type: 'stepDoneConfirmed', stepId, timeSpentSeconds: 120 });
    await vi.advanceTimersByTimeAsync(0);

    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('moving');
    expect(actor.getSnapshot().context.completedDue).toEqual({ date: '2026-12-15', time: '09:30' });
  });

  it('closes the confirmation on the next change, and on undo', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      priority: 'none' as const,
      notes: '',
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['friday' as const] },
        ends: { type: 'never' as const },
      },
      title: 'Water plants',
      status: 'ready' as const,
      due: { date: '2026-12-18', time: null },
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fill the can',
          estimateSeconds: 120,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const restartedTask = { ...task, due: { date: '2026-12-25', time: null } };
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: restartedTask });
    const restoreProgress = vi
      .fn<TaskEditorApiInterface['restoreProgress']>()
      .mockResolvedValue({ type: 'restored', task });
    const { actor } = await startReadyEditor({ task, completeTask, restoreProgress });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(1000);
    const draft = actor.getSnapshot().context.draft;
    actor.send({ type: 'titleChanged', draft: { ...draft, title: 'Water the plants' } });

    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('hidden');

    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('moving');

    actor.send({ type: 'undoRequested' });

    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('hidden');

    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.due).toEqual({ date: '2026-12-18', time: '' });
  });

  it('closes the confirmation by hand and keeps the completion', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      priority: 'none' as const,
      notes: '',
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      title: 'Feed the cat',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      groups: [],
      steps: [
        {
          id: '9b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
          title: 'Fill the bowl',
          estimateSeconds: 60,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const completeTask = vi.fn<TaskEditorApiInterface['completeTask']>().mockResolvedValue({
      type: 'completed',
      task: { ...task, due: { date: '2026-12-16', time: null } },
    });
    const { actor } = await startReadyEditor({ task, completeTask });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'completionClosed' });

    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('hidden');
    expect(actor.getSnapshot().context.draft.due).toEqual({ date: '2026-12-16', time: '' });
    expect(toTaskEditorStatus(actor.getSnapshot()).canUndo).toBe(true);
  });
});
