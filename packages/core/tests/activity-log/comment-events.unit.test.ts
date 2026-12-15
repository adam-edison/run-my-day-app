import { describe, expect, it } from 'vitest';

import {
  activityEventSchema,
  toCommentDeletedEvent,
  toCommentEditedEvents,
} from '../../src/activity-log/activity-log';

const comment = {
  id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
  createdAt: '2026-12-10T10:00:00.000Z',
  text: 'Plumber says the valve is worn',
};

describe('comment events', () => {
  it('records an edit with the old and new text', () => {
    const edited = { ...comment, text: 'Plumber says the valve is old' };

    expect(toCommentEditedEvents(comment, edited, '2026-12-11T09:00:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-11T09:00:00.000Z',
        itemType: 'comment',
        itemId: comment.id,
        eventType: 'edited',
        changes: {
          text: { old: 'Plumber says the valve is worn', new: 'Plumber says the valve is old' },
        },
      },
    ]);
  });

  it('records no edit when the text stays the same', () => {
    expect(toCommentEditedEvents(comment, { ...comment }, '2026-12-11T09:00:00.000Z')).toEqual([]);
  });

  it('records a deletion with the old text', () => {
    expect(toCommentDeletedEvent(comment, '2026-12-11T09:00:00.000Z')).toEqual({
      occurredAt: '2026-12-11T09:00:00.000Z',
      itemType: 'comment',
      itemId: comment.id,
      eventType: 'deleted',
      changes: { text: { old: 'Plumber says the valve is worn', new: null } },
    });
  });

  it('refuses a stored comment edit with empty old text', () => {
    const event = {
      id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      occurredAt: '2026-12-11T09:00:00.000Z',
      itemType: 'comment',
      itemId: comment.id,
      eventType: 'edited',
      changes: { text: { old: '', new: 'Plumber says the valve is old' } },
    };

    expect(activityEventSchema.safeParse(event).success).toBe(false);
  });
});
