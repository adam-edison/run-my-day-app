import { describe, expect, it } from 'vitest';

import { toLastCompletion } from '../../src/activity-log/task-completion.helpers';
import {
  reopenSteps,
  toStatusAfterReopen,
  toStatusAfterSteps,
} from '../../src/task/task-progress.helpers';

describe('undoing a completion', () => {
  it('unchecks "Buy stamps", removes its 35 min, and gives the task back the Ready status', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const steps = [
      {
        id: stepId,
        title: 'Buy stamps',
        estimateSeconds: 1200,
        status: 'done' as const,
        timeSpentSeconds: 2100,
      },
    ];
    const events = [
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-12T15:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'ready' as const, new: 'done' as const } },
      },
    ];

    const reopened = reopenSteps(steps, [stepId]);
    const { statusBeforeDone } = toLastCompletion(events, taskId);

    expect(reopened).toEqual([
      {
        id: stepId,
        title: 'Buy stamps',
        estimateSeconds: 1200,
        status: 'ready',
        timeSpentSeconds: null,
      },
    ]);
    expect(toStatusAfterReopen(reopened, 'done', statusBeforeDone)).toBe('ready');
  });

  it('moves "Clean kitchen" from Done to Started, reopening the steps the completion closed', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const countersId = '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60';
    const floorId = '9b3e4f5a-6d7c-4e8f-a0b1-2c3d4e5f6071';
    const steps = [
      {
        id: dishesId,
        title: 'Dishes',
        estimateSeconds: 600,
        status: 'done' as const,
        timeSpentSeconds: 720,
      },
      {
        id: countersId,
        title: 'Counters',
        estimateSeconds: 300,
        status: 'done' as const,
        timeSpentSeconds: 300,
      },
      {
        id: floorId,
        title: 'Floor',
        estimateSeconds: 600,
        status: 'done' as const,
        timeSpentSeconds: 600,
      },
    ];
    const events = [
      {
        id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        occurredAt: '2026-12-12T09:00:00.000Z',
        itemType: 'step' as const,
        itemId: dishesId,
        eventType: 'statusChanged' as const,
        changes: {
          status: { old: 'ready' as const, new: 'done' as const },
          timeSpentSeconds: { old: null, new: 720 },
        },
      },
      {
        id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-12T18:00:00.000Z',
        itemType: 'step' as const,
        itemId: countersId,
        eventType: 'statusChanged' as const,
        changes: {
          status: { old: 'ready' as const, new: 'done' as const },
          timeSpentSeconds: { old: null, new: 300 },
        },
      },
      {
        id: '3c4d5e6f-7a8b-4c9d-8e0f-2a3b4c5d6e7f',
        occurredAt: '2026-12-12T18:00:00.000Z',
        itemType: 'step' as const,
        itemId: floorId,
        eventType: 'statusChanged' as const,
        changes: {
          status: { old: 'ready' as const, new: 'done' as const },
          timeSpentSeconds: { old: null, new: 600 },
        },
      },
      {
        id: '4d5e6f7a-8b9c-4d0e-9f1a-3b4c5d6e7f80',
        occurredAt: '2026-12-12T18:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'started' as const, new: 'done' as const } },
      },
    ];

    const { stepIds } = toLastCompletion(events, taskId);
    const reopened = reopenSteps(steps, stepIds);

    expect(reopened.map(step => [step.title, step.status, step.timeSpentSeconds])).toEqual([
      ['Dishes', 'done', 720],
      ['Counters', 'ready', null],
      ['Floor', 'ready', null],
    ]);
    expect(toStatusAfterSteps(reopened, 'started')).toBe('started');
  });
});
