import { describe, expect, it } from 'vitest';

import { reviewInboxTask } from '../../src/inbox-review/inbox-review.helpers';
import { initialTaskCaptureContents } from '../../src/task-capture/task-capture.domain';

describe('inbox review', () => {
  it('gives "Call the dentist" the Inbox status by quick capture, then moves it to Ready when accepted', () => {
    const captured = { ...initialTaskCaptureContents.request, title: 'Call the dentist' };

    const outcome = reviewInboxTask(captured, { action: 'accept' });

    expect(captured.status).toBe('inbox');
    expect(outcome).toEqual({
      type: 'reviewed',
      change: { status: 'ready', snoozedUntil: null, duplicateOfTaskId: null },
    });
  });

  it('moves a declined Inbox task to Canceled', () => {
    const outcome = reviewInboxTask({ status: 'inbox' }, { action: 'decline' });

    expect(outcome).toEqual({
      type: 'reviewed',
      change: { status: 'canceled', snoozedUntil: null, duplicateOfTaskId: null },
    });
  });

  it('moves an Inbox task marked as a duplicate to Canceled and links it to the existing task', () => {
    const existingId = '1f0c6f52-4d0e-4a43-9d7a-3c1c2b8e6a10';

    const outcome = reviewInboxTask(
      { status: 'inbox' },
      { action: 'markDuplicate', duplicateOfTaskId: existingId }
    );

    expect(outcome).toEqual({
      type: 'reviewed',
      change: { status: 'canceled', snoozedUntil: null, duplicateOfTaskId: existingId },
    });
  });

  it('keeps a snoozed task in the Inbox status until the chosen time', () => {
    const outcome = reviewInboxTask(
      { status: 'inbox' },
      { action: 'snooze', snoozedUntil: '2026-12-17T14:00:00.000Z' }
    );

    expect(outcome).toEqual({
      type: 'reviewed',
      change: {
        status: 'inbox',
        snoozedUntil: '2026-12-17T14:00:00.000Z',
        duplicateOfTaskId: null,
      },
    });
  });

  it('leaves a task that is no longer in the Inbox as it is', () => {
    const outcome = reviewInboxTask({ status: 'ready' }, { action: 'decline' });

    expect(outcome).toEqual({ type: 'notInInbox' });
  });
});
