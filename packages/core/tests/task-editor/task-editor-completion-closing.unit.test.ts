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

describe('closing the completion confirmation of a recurring task in the task editor machine', () => {
  it('closes the confirmation by hand and keeps the completion', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      priority: 'none' as const,
      notes: '',
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      title: 'Feed the cat',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null, isOptional: false },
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
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const completeTask = vi.fn<TaskEditorApiInterface['completeTask']>().mockResolvedValue({
      type: 'completed',
      task: { ...task, due: { date: '2026-12-16', time: null, isOptional: false } },
    });
    const { actor } = await startReadyEditor({ task, completeTask });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'completionClosed' });

    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('hidden');
    expect(actor.getSnapshot().context.draft.due).toEqual({
      date: '2026-12-16',
      time: '',
      isOptional: false,
    });
    expect(toTaskEditorStatus(actor.getSnapshot()).canUndo).toBe(true);
  });
});
