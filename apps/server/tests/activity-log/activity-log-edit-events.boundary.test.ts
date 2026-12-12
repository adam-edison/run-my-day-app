import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { ActivityLogRepository } from '../../src/activity-log/activity-log.repository';

describe('edited events in the activity log with PostgreSQL', () => {
  it('finds an edited event only when it changed at or after the given time', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const event = {
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: 'Pay rent', new: 'Pay the rent' } },
    };

    const [recent, stale] = await database.runAsUser({
      userId,
      run: async transaction => {
        const activityLog = new ActivityLogRepository({ databaseTransaction: transaction });
        const [id = ''] = await activityLog.addEvents([event], userId);
        const query = { id, itemId: event.itemId };
        return Promise.all([
          activityLog.findOpenEditEvents({ ...query, since: '2026-12-10T10:05:00.000Z' }, userId),
          activityLog.findOpenEditEvents({ ...query, since: '2026-12-10T10:05:01.000Z' }, userId),
        ]);
      },
    });

    expect(recent).toEqual([{ ...event, id: expect.any(String) }]);
    expect(stale).toEqual([]);
  });

  it('replaces an edited event with merged changes and a later time', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const event = {
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: 'Pay rent', new: 'Pay the rent' } },
    };

    const events = await database.runAsUser({
      userId,
      run: async transaction => {
        const activityLog = new ActivityLogRepository({ databaseTransaction: transaction });
        const [id = ''] = await activityLog.addEvents([event], userId);
        await activityLog.replaceEditedEvent(
          {
            ...event,
            id,
            occurredAt: '2026-12-10T10:08:00.000Z',
            changes: { title: { old: 'Pay rent', new: 'Pay December rent' } },
          },
          userId
        );
        return activityLog.findEvents(userId);
      },
    });

    expect(events).toEqual([
      {
        ...event,
        id: expect.any(String),
        occurredAt: '2026-12-10T10:08:00.000Z',
        changes: { title: { old: 'Pay rent', new: 'Pay December rent' } },
      },
    ]);
  });

  it("deletes the user's own event and leaves another user's event with that ID", async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    const event = {
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: 'Pay rent', new: 'Pay the rent' } },
    };

    const [id = ''] = await database.runAsUser({
      userId,
      run: transaction =>
        new ActivityLogRepository({ databaseTransaction: transaction }).addEvents([event], userId),
    });
    await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new ActivityLogRepository({ databaseTransaction: transaction }).deleteEvent(
          id,
          otherUserId
        ),
    });
    const kept = await database.runAsUser({
      userId,
      run: transaction =>
        new ActivityLogRepository({ databaseTransaction: transaction }).findEvents(userId),
    });
    await database.runAsUser({
      userId,
      run: transaction =>
        new ActivityLogRepository({ databaseTransaction: transaction }).deleteEvent(id, userId),
    });
    const deleted = await database.runAsUser({
      userId,
      run: transaction =>
        new ActivityLogRepository({ databaseTransaction: transaction }).findEvents(userId),
    });

    expect(kept).toEqual([{ ...event, id }]);
    expect(deleted).toEqual([]);
  });
});
