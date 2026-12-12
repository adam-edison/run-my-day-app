import { describe, expect, it } from 'vitest';

import { newActivityEventSchema } from '../../src/activity-log/activity-log.domain';
import {
  toTaskAddedEvent,
  toTaskDeletedEvent,
  toTaskEditedEvents,
} from '../../src/activity-log/task-events.helpers';

describe('task events in the activity log', () => {
  it('records a task add with its time, its task, and each new value', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Pay rent',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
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
            { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
          ],
        },
      },
    });
  });

  it('records a task delete with its time, its task, and each old value', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Pay rent',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
      ],
    };

    expect(toTaskDeletedEvent(task, '2026-12-11T09:30:00.000Z')).toEqual({
      occurredAt: '2026-12-11T09:30:00.000Z',
      itemType: 'task',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'deleted',
      changes: {
        title: { old: 'Pay rent', new: null },
        steps: {
          old: [
            { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
          ],
          new: null,
        },
      },
    });
  });

  it('records a title edit with only the old and new title', () => {
    const steps = [
      { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
    ];
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Pay rent',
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

  it('records a step change as an edit of the task’s steps', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Clean kitchen',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
      ],
    };
    const after = {
      ...before,
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 300 },
      ],
    };

    expect(toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: {
          steps: {
            old: [
              { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
            ],
            new: [
              { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 300 },
            ],
          },
        },
      },
    ]);
  });

  it('records a due date move with the old and new due date and time', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: { date: '2026-12-18', time: null },
      title: 'Submit form',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Submit form', estimateSeconds: 300 },
      ],
    };
    const after = { ...before, due: { date: '2026-12-19', time: '17:00' } };

    expect(toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: {
          due: {
            old: { date: '2026-12-18', time: null },
            new: { date: '2026-12-19', time: '17:00' },
          },
        },
      },
    ]);
  });

  it('records a cleared due date with a new value of null', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: { date: '2026-12-18', time: '17:00' },
      title: 'Submit form',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Submit form', estimateSeconds: 300 },
      ],
    };
    const after = { ...before, due: null };

    const events = toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z');

    expect(events.map(event => event.changes)).toEqual([
      { due: { old: { date: '2026-12-18', time: '17:00' }, new: null } },
    ]);
  });

  it('records no edit when a save changes no field', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Pay rent',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
      ],
    };

    expect(toTaskEditedEvents(task, { ...task }, '2026-12-10T10:05:00.000Z')).toEqual([]);
  });

  it('refuses an edit event that changes no field', () => {
    const result = newActivityEventSchema.safeParse({
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'task',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited',
      changes: {},
    });

    expect(result.success).toBe(false);
  });

  it('refuses an add event with an old title', () => {
    const result = newActivityEventSchema.safeParse({
      occurredAt: '2026-12-10T10:00:00.000Z',
      itemType: 'task',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'added',
      changes: {
        title: { old: 'Pay rent', new: 'Pay rent' },
        steps: {
          old: null,
          new: [
            { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Pay rent', estimateSeconds: 300 },
          ],
        },
      },
    });

    expect(result.success).toBe(false);
  });
});
