import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { ActivityLogRepository } from '../../src/activity-log/activity-log.repository';

describe('event IDs that the app chooses, in the activity log with PostgreSQL', () => {
  it('adds an event under the ID it was given', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const event = {
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: 'Pay rent', new: 'Pay the rent' } },
    };

    const result = await database.runAsUser({
      userId,
      run: async transaction => {
        const activityLog = new ActivityLogRepository({ databaseTransaction: transaction });
        const ids = await activityLog.addEventWithId(
          event,
          '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          userId
        );
        const events = await activityLog.findEvents(userId);
        return { ids, events };
      },
    });

    expect(result).toEqual({
      ids: ['3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e'],
      events: [{ ...event, id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e' }],
    });
  });

  it('adds 10,989 events in one call, in their order', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const events = Array.from({ length: 10_989 }, (_, index) => ({
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: `Title ${index}`, new: `Title ${index + 1}` } },
    }));

    const found = await database.runAsUser({
      userId,
      run: async transaction => {
        const activityLog = new ActivityLogRepository({ databaseTransaction: transaction });
        await activityLog.addEvents(events, userId);
        return activityLog.findEvents(userId);
      },
    });

    expect(found.map(event => event.changes)).toEqual(events.map(event => event.changes));
  });

  it("adds no event when another user's event already has the given ID", async () => {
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

    await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new ActivityLogRepository({ databaseTransaction: transaction }).addEventWithId(
          event,
          '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
          otherUserId
        ),
    });
    const result = await database.runAsUser({
      userId,
      run: async transaction => {
        const activityLog = new ActivityLogRepository({ databaseTransaction: transaction });
        const ids = await activityLog.addEventWithId(
          event,
          '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
          userId
        );
        const events = await activityLog.findEvents(userId);
        return { ids, events };
      },
    });

    expect(result).toEqual({ ids: [], events: [] });
  });
});
