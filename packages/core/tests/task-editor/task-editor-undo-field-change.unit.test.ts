import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('undo steps across fields in the task editor machine', () => {
  it('starts a new undo step when typing moves to a different field', async () => {
    const payStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: payStepId,
          title: 'Pay',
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
        key: payStepId,
        title: 'Pay',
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
    const renamed = [
      {
        key: payStepId,
        title: 'Pay online',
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
    const { actor } = await startReadyEditor({ task });

    actor.send({
      type: 'titleChanged',
      draft: {
        title: 'Pay the rent',
        status: 'ready' as const,
        priority: 'none' as const,
        categoryId: null,
        tagIds: [],
        notes: '',
        groups: [],
        steps,
        due,
        repeat: null,
      },
    });
    actor.send({
      type: 'stepsChanged',
      draft: {
        title: 'Pay the rent',
        status: 'ready' as const,
        priority: 'none' as const,
        categoryId: null,
        tagIds: [],
        notes: '',
        groups: [],
        steps: renamed,
        due,
        repeat: null,
      },
      timing: 'typed',
    });
    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft).toMatchObject({ title: 'Pay the rent', steps });

    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft.title).toBe('Pay rent');
  });
});
