import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('marking a step done during a waiting save in the task editor machine', () => {
  it('ignores a step marked done while a change is still waiting to be saved', async () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Buy stamps',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: stepId,
          title: 'Buy stamps',
          estimateSeconds: 1200,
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
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'titleChanged', draft: { ...draft, title: 'Buy stamps today' } });
    actor.send({ type: 'stepDoneConfirmed', stepId, timeSpentSeconds: null });

    expect(taskApi.markStepDone).not.toHaveBeenCalled();
  });
});
