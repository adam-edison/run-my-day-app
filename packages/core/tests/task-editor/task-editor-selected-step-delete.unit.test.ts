import { describe, expect, it } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

describe('deleting selected steps in the task editor machine', () => {
  it('deletes selected steps only while selecting, and clears the selection after', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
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
    const draft = {
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      steps: [
        {
          key: 'counters',
          title: 'Counters',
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
    };
    const { actor } = await startReadyEditor({ task });

    expect(actor.getSnapshot().can({ type: 'stepsDeleted', draft })).toBe(false);

    actor.send({ type: 'selectStarted' });
    actor.send({ type: 'stepToggled', key: 'dishes' });
    actor.send({ type: 'stepsDeleted', draft });

    expect(actor.getSnapshot().matches({ open: { steps: 'selecting' } })).toBe(true);
    expect(actor.getSnapshot().context.selectedKeys).toEqual([]);
  });
});
