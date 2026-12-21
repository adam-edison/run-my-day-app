import { describe, expect, it } from 'vitest';

import { toLastProgressEventIds } from '../../src/activity-log/progress-events.helpers';

describe('events removed by an undo of progress', () => {
  it('picks every event of the last completion, including the due date move, and keeps the earlier completion', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const events = [
      {
        id: '1b7c2d3e-4f5a-4b6c-9d7e-8f9a0b1c2d3e',
        occurredAt: '2026-12-11T09:00:00.000Z',
        itemType: 'step' as const,
        itemId: stepId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'ready' as const, new: 'done' as const } },
      },
      {
        id: '2c8d3e4f-5a6b-4c7d-8e8f-9a0b1c2d3e4f',
        occurredAt: '2026-12-11T09:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'ready' as const, new: 'done' as const } },
      },
      {
        id: '3d9e4f5a-6b7c-4d8e-9f9a-0b1c2d3e4f5a',
        occurredAt: '2026-12-18T09:00:00.000Z',
        itemType: 'step' as const,
        itemId: stepId,
        eventType: 'statusChanged' as const,
        changes: {
          status: { old: 'ready' as const, new: 'done' as const },
          timeSpentSeconds: { old: null, new: 600 },
        },
      },
      {
        id: '4e0f5a6b-7c8d-4e9f-8a0b-1c2d3e4f5a6b',
        occurredAt: '2026-12-18T09:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'edited' as const,
        changes: {
          due: {
            old: { date: '2026-12-18', time: null, isOptional: false },
            new: { date: '2026-12-25', time: null, isOptional: false },
          },
        },
      },
    ];

    const restored = [
      {
        id: stepId,
        title: 'Fill the can',
        estimateSeconds: 120,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    expect(toLastProgressEventIds(events, { steps: restored, groups: [] })).toEqual([
      '3d9e4f5a-6b7c-4d8e-9f9a-0b1c2d3e4f5a',
      '4e0f5a6b-7c8d-4e9f-8a0b-1c2d3e4f5a6b',
    ]);
  });

  it('picks the step done event and keeps a later status change from the status menu', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const events = [
      {
        id: '1b7c2d3e-4f5a-4b6c-9d7e-8f9a0b1c2d3e',
        occurredAt: '2026-12-11T15:00:00.000Z',
        itemType: 'step' as const,
        itemId: floorId,
        eventType: 'statusChanged' as const,
        changes: {
          status: { old: 'ready' as const, new: 'done' as const },
          timeSpentSeconds: { old: null, new: 300 },
        },
      },
      {
        id: '2c8d3e4f-5a6b-4c7d-8e8f-9a0b1c2d3e4f',
        occurredAt: '2026-12-11T15:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'ready' as const, new: 'started' as const } },
      },
      {
        id: '3d9e4f5a-6b7c-4d8e-9f9a-0b1c2d3e4f5a',
        occurredAt: '2026-12-11T15:01:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'started' as const, new: 'inbox' as const } },
      },
    ];

    const restored = [
      {
        id: floorId,
        title: 'Mop the floor',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    expect(toLastProgressEventIds(events, { steps: restored, groups: [] })).toEqual([
      '1b7c2d3e-4f5a-4b6c-9d7e-8f9a0b1c2d3e',
      '2c8d3e4f-5a6b-4c7d-8e8f-9a0b1c2d3e4f',
    ]);
  });

  it('picks nothing when the last step status change started from a different status than the undo restores', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const events = [
      {
        id: '1b7c2d3e-4f5a-4b6c-9d7e-8f9a0b1c2d3e',
        occurredAt: '2026-12-11T15:00:00.000Z',
        itemType: 'step' as const,
        itemId: stepId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'current' as const, new: 'done' as const } },
      },
    ];
    const restored = [
      {
        id: stepId,
        title: 'Fill the can',
        estimateSeconds: 120,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    expect(toLastProgressEventIds(events, { steps: restored, groups: [] })).toEqual([]);
  });

  it('picks no events when the due date moved by hand after the last completion', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const events = [
      {
        id: '1b7c2d3e-4f5a-4b6c-9d7e-8f9a0b1c2d3e',
        occurredAt: '2026-12-11T09:00:00.000Z',
        itemType: 'step' as const,
        itemId: stepId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'ready' as const, new: 'done' as const } },
      },
      {
        id: '2c8d3e4f-5a6b-4c7d-8e8f-9a0b1c2d3e4f',
        occurredAt: '2026-12-11T09:00:00.000Z',
        itemType: 'step' as const,
        itemId: stepId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'done' as const, new: 'ready' as const } },
      },
      {
        id: '3d9e4f5a-6b7c-4d8e-9f9a-0b1c2d3e4f5a',
        occurredAt: '2026-12-12T09:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'edited' as const,
        changes: {
          due: {
            old: { date: '2026-12-18', time: null, isOptional: false },
            new: { date: '2026-12-25', time: null, isOptional: false },
          },
        },
      },
    ];
    const restored = [
      {
        id: stepId,
        title: 'Fill the can',
        estimateSeconds: 120,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    expect(toLastProgressEventIds(events, { steps: restored, groups: [] })).toEqual([]);
  });
});
