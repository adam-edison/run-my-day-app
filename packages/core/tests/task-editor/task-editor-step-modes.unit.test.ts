import { describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

describe('step modes in the task editor machine', () => {
  it('accepts step edits only while editing, not while selecting or dragging', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const draft = {
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      steps: [],
      due: { date: '', time: '' },
      repeat: null,
    };
    const stepsChanged = { type: 'stepsChanged' as const, draft, timing: 'tapped' as const };
    const { actor } = await startReadyEditor({ task });

    expect(actor.getSnapshot().can(stepsChanged)).toBe(true);

    actor.send({ type: 'selectStarted' });

    expect(actor.getSnapshot().can(stepsChanged)).toBe(false);

    actor.send({ type: 'selectEnded' });
    actor.send({ type: 'dragStarted' });

    expect(actor.getSnapshot().can(stepsChanged)).toBe(false);
    expect(actor.getSnapshot().can({ type: 'selectStarted' })).toBe(false);

    actor.send({ type: 'dragEnded' });

    expect(actor.getSnapshot().matches({ open: { steps: 'editing' } })).toBe(true);
  });

  it('keeps the selection after copying and hands the copied steps to the copy effect', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const copySteps = vi.fn();
    const { actor } = await startReadyEditor({ task, copySteps });
    const copied = [
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    actor.send({ type: 'selectStarted' });
    actor.send({ type: 'stepToggled', key: 'counters' });
    actor.send({ type: 'copied', steps: copied });

    expect(copySteps).toHaveBeenCalledExactlyOnceWith(copied);
    expect(actor.getSnapshot().context.selectedKeys).toEqual(['counters']);
  });

  it('selects every step, then none, and clears the selection when selecting ends', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const { actor } = await startReadyEditor({ task });

    actor.send({ type: 'selectStarted' });
    actor.send({ type: 'allSelected', keys: ['dishes', 'counters'] });

    expect(actor.getSnapshot().context.selectedKeys).toEqual(['dishes', 'counters']);

    actor.send({ type: 'noneSelected' });

    expect(actor.getSnapshot().context.selectedKeys).toEqual([]);

    actor.send({ type: 'stepToggled', key: 'dishes' });
    actor.send({ type: 'selectEnded' });

    expect(actor.getSnapshot().context.selectedKeys).toEqual([]);
  });

  it('deletes selected steps only while selecting, and clears the selection after', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const draft = {
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      steps: [
        {
          key: 'counters',
          title: 'Counters',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
        },
      ],
      due: { date: '', time: '' },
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

  it('keeps the selection and shows the last-step message when deleting every step is refused', async () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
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
