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

describe('completions that show no completion confirmation in the task editor machine', () => {
  it('shows no confirmation when marking a step done leaves other steps to do', async () => {
    const firstStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const firstStep = {
      id: firstStepId,
      title: 'Fill the can',
      estimateSeconds: 120,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
    const secondStep = {
      id: '8a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      title: 'Water each pot',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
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
      title: 'Water plants',
      status: 'ready' as const,
      groups: [],
      due: { date: '2026-12-15', time: null, isOptional: false },
      steps: [firstStep, secondStep],
    };
    const markedTask = {
      ...task,
      status: 'started' as const,
      steps: [{ ...firstStep, status: 'done' as const, timeSpentSeconds: 120 }, secondStep],
    };
    const markStepDone = vi
      .fn<TaskEditorApiInterface['markStepDone']>()
      .mockResolvedValue({ type: 'markedDone', task: markedTask });
    const { actor } = await startReadyEditor({ task, markStepDone });

    actor.send({ type: 'stepDoneConfirmed', stepId: firstStepId, timeSpentSeconds: 120 });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.steps[0]?.status).toBe('done');
    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('hidden');
  });

  it('shows no confirmation when completing a one-time task', async () => {
    const step = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      title: 'Call the bank',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      priority: 'none' as const,
      notes: '',
      repeat: null,
      title: 'Call the bank',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null, isOptional: false },
      groups: [],
      steps: [step],
    };
    const doneTask = {
      ...task,
      status: 'done' as const,
      groups: [],
      steps: [{ ...step, status: 'done' as const, timeSpentSeconds: 300 }],
    };
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: doneTask });
    const { actor } = await startReadyEditor({ task, completeTask });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.status).toBe('done');
    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('hidden');
  });

  it('shows no confirmation when completing a recurring task on its last due date', async () => {
    const step = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      title: 'Fill the can',
      estimateSeconds: 120,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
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
        ends: { type: 'afterCount' as const, count: 1, completedCount: 0 },
      },
      title: 'Water plants',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null, isOptional: false },
      groups: [],
      steps: [step],
    };
    const endedTask = {
      ...task,
      repeat: null,
      status: 'done' as const,
      groups: [],
      steps: [{ ...step, status: 'done' as const, timeSpentSeconds: 120 }],
    };
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: endedTask });
    const { actor } = await startReadyEditor({ task, completeTask });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.draft.status).toBe('done');
    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('hidden');
  });
});
