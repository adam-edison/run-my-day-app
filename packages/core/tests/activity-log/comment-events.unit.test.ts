import { describe, expect, it } from 'vitest';

import {
  activityEventSchema,
  toCommentDeletedEvents,
  toCommentEditAction,
} from '../../src/activity-log/activity-log';

describe('comment events', () => {
  it('records an add with the text and the task', () => {
    const change = {
      commentId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      before: { type: 'missing' as const },
      after: { type: 'present' as const, text: 'Plumber says the valve is worn' },
    };

    expect(toCommentEditAction([], change, '2026-12-11T09:00:00.000Z')).toEqual({
      type: 'add',
      event: {
        occurredAt: '2026-12-11T09:00:00.000Z',
        itemType: 'comment',
        itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
        eventType: 'added',
        changes: { text: { old: null, new: 'Plumber says the valve is worn' } },
      },
    });
  });

  it('records an edit with the old and new text and the task', () => {
    const change = {
      commentId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      before: { type: 'present' as const, text: 'Plumber says the valve is worn' },
      after: { type: 'present' as const, text: 'Plumber says the valve is old' },
    };

    expect(toCommentEditAction([], change, '2026-12-11T09:00:00.000Z')).toEqual({
      type: 'add',
      event: {
        occurredAt: '2026-12-11T09:00:00.000Z',
        itemType: 'comment',
        itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
        eventType: 'edited',
        changes: {
          text: { old: 'Plumber says the valve is worn', new: 'Plumber says the valve is old' },
        },
      },
    });
  });

  it('records nothing when the text stays the same', () => {
    const change = {
      commentId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      before: { type: 'present' as const, text: 'Valve ordered' },
      after: { type: 'present' as const, text: 'Valve ordered' },
    };

    expect(toCommentEditAction([], change, '2026-12-11T09:00:00.000Z')).toEqual({ type: 'none' });
  });

  it('keeps one added event with the last text when the comment is edited in the same visit', () => {
    const openAdd = {
      id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      occurredAt: '2026-12-11T09:00:00.000Z',
      itemType: 'comment' as const,
      itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      eventType: 'added' as const,
      changes: { text: { old: null, new: 'Valve ordered' } },
    };
    const change = {
      commentId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      before: { type: 'present' as const, text: 'Valve ordered' },
      after: { type: 'present' as const, text: 'Valve ordered, arrives Friday' },
    };

    expect(toCommentEditAction([openAdd], change, '2026-12-11T09:01:00.000Z')).toEqual({
      type: 'replace',
      event: {
        id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        occurredAt: '2026-12-11T09:01:00.000Z',
        itemType: 'comment',
        itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
        eventType: 'added',
        changes: { text: { old: null, new: 'Valve ordered, arrives Friday' } },
      },
    });
  });

  it('removes the added event when the comment is deleted in the same visit', () => {
    const openAdd = {
      id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      occurredAt: '2026-12-11T09:00:00.000Z',
      itemType: 'comment' as const,
      itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      eventType: 'added' as const,
      changes: { text: { old: null, new: 'Temporary note' } },
    };
    const change = {
      commentId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      before: { type: 'present' as const, text: 'Temporary note' },
      after: { type: 'missing' as const },
    };

    expect(toCommentEditAction([openAdd], change, '2026-12-11T09:01:00.000Z')).toEqual({
      type: 'delete',
      id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    });
  });

  it('turns an edit and then a deletion in one visit into a deletion with the first text', () => {
    const openEdit = {
      id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      occurredAt: '2026-12-11T09:00:00.000Z',
      itemType: 'comment' as const,
      itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      eventType: 'edited' as const,
      changes: { text: { old: 'Valve ordered', new: 'Valve arrived' } },
    };
    const change = {
      commentId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
      before: { type: 'present' as const, text: 'Valve arrived' },
      after: { type: 'missing' as const },
    };

    expect(toCommentEditAction([openEdit], change, '2026-12-11T09:01:00.000Z')).toEqual({
      type: 'replace',
      event: {
        id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        occurredAt: '2026-12-11T09:01:00.000Z',
        itemType: 'comment',
        itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
        eventType: 'deleted',
        changes: { text: { old: 'Valve ordered', new: null } },
      },
    });
  });

  it('records a deletion with the old text and the task for each comment of a deleted task', () => {
    const comments = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        createdAt: '2026-12-10T10:00:00.000Z',
        text: 'Valve ordered',
      },
      {
        id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
        createdAt: '2026-12-10T09:00:00.000Z',
        text: 'Plumber says the valve is worn',
      },
    ];

    expect(
      toCommentDeletedEvents(
        comments,
        '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
        '2026-12-11T09:00:00.000Z'
      )
    ).toEqual([
      {
        occurredAt: '2026-12-11T09:00:00.000Z',
        itemType: 'comment',
        itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
        eventType: 'deleted',
        changes: { text: { old: 'Valve ordered', new: null } },
      },
      {
        occurredAt: '2026-12-11T09:00:00.000Z',
        itemType: 'comment',
        itemId: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
        taskId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
        eventType: 'deleted',
        changes: { text: { old: 'Plumber says the valve is worn', new: null } },
      },
    ]);
  });

  it('refuses a stored comment event without its task', () => {
    const event = {
      id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      occurredAt: '2026-12-11T09:00:00.000Z',
      itemType: 'comment',
      itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      eventType: 'edited',
      changes: { text: { old: 'Valve ordered', new: 'Valve arrived' } },
    };

    expect(activityEventSchema.safeParse(event).success).toBe(false);
  });
});
