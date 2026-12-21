import { describe, expect, it } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

describe('refused step deletes in the task editor machine', () => {
  it('keeps the selection and shows the last-step message when deleting every step is refused', async () => {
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
    const { actor } = await startReadyEditor({ task });

    actor.send({ type: 'selectStarted' });
    actor.send({ type: 'allSelected', keys: ['dishes', 'counters'] });
    actor.send({ type: 'stepDeleteRefused' });

    expect(actor.getSnapshot().matches({ open: { steps: 'selecting' } })).toBe(true);
    expect(actor.getSnapshot().context).toMatchObject({
      selectedKeys: ['dishes', 'counters'],
      stepsError: 'A task needs at least one step.',
    });
  });
});
