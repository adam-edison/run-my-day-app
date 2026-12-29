import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { ActivityLogRepository } from '../../src/activity-log/activity-log.repository';

describe('edited events in the activity log with PostgreSQL', () => {
  it("finds only the task's latest event, by time and then by write order", async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const itemId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const events = [
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task' as const,
        itemId,
        eventType: 'edited' as const,
        changes: { title: { old: 'Pay rent', new: 'Pay the rent' } },
      },
      {
        occurredAt: '2026-12-10T10:06:00.000Z',
        itemType: 'task' as const,
        itemId,
        eventType: 'edited' as const,
        changes: { title: { old: 'Pay the rent', new: 'Pay December rent' } },
      },
      {
        occurredAt: '2026-12-10T10:06:00.000Z',
        itemType: 'task' as const,
        itemId,
        eventType: 'edited' as const,
        changes: { title: { old: 'Pay December rent', new: 'Pay January rent' } },
      },
      {
        occurredAt: '2026-12-10T10:07:00.000Z',
        itemType: 'task' as const,
        itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        eventType: 'edited' as const,
        changes: { title: { old: 'Call the dentist', new: 'Call the doctor' } },
      },
    ];

    const latest = await database.runAsUser({
      userId,
      run: async transaction => {
        const activityLog = new ActivityLogRepository({ databaseTransaction: transaction });
        await activityLog.addEvents(events, userId);
        return activityLog.findLatestChanges(itemId, userId);
      },
    });

    expect(latest).toEqual([{ ...events[2], id: expect.any(String) }]);
  });

  it('finds the edit of a task again after a run of the task starts', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const itemId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const edit = {
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'task' as const,
      itemId,
      eventType: 'edited' as const,
      changes: { title: { old: 'Post office', new: 'Post office trip' } },
    };
    const runStart = {
      occurredAt: '2026-12-10T10:06:00.000Z',
      itemType: 'task' as const,
      itemId,
      eventType: 'runStarted' as const,
      changes: { runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a' },
    };

    const latest = await database.runAsUser({
      userId,
      run: async transaction => {
        const activityLog = new ActivityLogRepository({ databaseTransaction: transaction });
        await activityLog.addEvents([edit, runStart], userId);
        return activityLog.findLatestChanges(itemId, userId);
      },
    });

    expect(latest).toEqual([{ ...edit, id: expect.any(String) }]);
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
        await activityLog.replaceEvent(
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
