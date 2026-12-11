import { describe, expect, it } from 'vitest';

import {
  toCommentDeletedEvent,
  toCommentEditedEvents,
} from '../../src/activity-log/comment-events.helpers';

describe('comment events in the activity log', () => {
  it('records a comment edit with the old and new text', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      text: 'Plumber comes Friday',
    };
    const after = { ...before, text: 'Plumber comes Monday' };

    expect(toCommentEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'comment',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: { text: { old: 'Plumber comes Friday', new: 'Plumber comes Monday' } },
      },
    ]);
  });

  it('records no event for an edit that keeps the text', () => {
    const comment = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      text: 'Plumber comes Friday',
    };

    expect(toCommentEditedEvents(comment, { ...comment }, '2026-12-10T10:05:00.000Z')).toEqual([]);
  });

  it('records a comment deletion with the old text', () => {
    const comment = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      text: 'Plumber comes Friday',
    };

    expect(toCommentDeletedEvent(comment, '2026-12-10T10:05:00.000Z')).toEqual({
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'comment',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'deleted',
      changes: { text: { old: 'Plumber comes Friday', new: null } },
    });
  });
});
