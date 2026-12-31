import { describe, expect, it } from 'vitest';

import { toTaskAddedEvent, toTaskEditedEvents } from '../../src/activity-log/task-events.helpers';
import { toStepChanges } from '../../src/activity-log/step-events.helpers';

describe('task events in the activity log', () => {
  it('records a task add with its time, its task, and each new value', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      groups: [],
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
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

    expect(toTaskAddedEvent(task, '2026-12-10T10:00:00.000Z')).toEqual({
      occurredAt: '2026-12-10T10:00:00.000Z',
      itemType: 'task',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'added',
      changes: {
        title: { old: null, new: 'Pay rent' },
        steps: {
          old: null,
          new: [
            {
              id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
              title: 'Pay rent',
              estimateSeconds: 300,
              loopCount: 1,
              waitForDone: false,
            },
          ],
        },
      },
    });
  });

  it('records a title edit with only the old and new title', () => {
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay rent',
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
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Pay rent',
      groups: [],
      steps,
    };
    const after = { ...before, title: 'Pay December rent' };

    expect(toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: { title: { old: 'Pay rent', new: 'Pay December rent' } },
      },
    ]);
  });

  it('records a step estimate change as a change of the step, not of the task', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Clean kitchen',
      groups: [],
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
    const after = {
      ...before,
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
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

    expect(toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([]);
    expect(toStepChanges({ before, after, ownSounds: [] })).toEqual([
      {
        stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        before: {
          type: 'present',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          announcesStart: true,
        },
        after: {
          type: 'present',
          title: 'Dishes',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          announcesStart: true,
        },
      },
    ]);
  });
});
