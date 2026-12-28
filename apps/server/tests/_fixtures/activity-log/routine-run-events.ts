import type { RunEndRecord, RunStartRecord } from '@run-my-day/core/routine-run';

import { createAppDatabaseClient } from '../database/test-database';
import { ActivityLogRepository } from '../../../src/activity-log/activity-log.repository';
import { ActivityLogService } from '../../../src/activity-log/activity-log.service';
import { DerivedIdClient } from '../../../src/activity-log/derived-id.client';

export async function recordRunWithEndSentTwice(
  userId: string,
  runStart: RunStartRecord,
  runEnd: RunEndRecord
) {
  const database = createAppDatabaseClient();
  return database.runAsUser({
    userId,
    run: async transaction => {
      const activityLogRepository = new ActivityLogRepository({ databaseTransaction: transaction });
      const service = new ActivityLogService({
        signedInUser: { id: userId },
        activityLogRepository,
        derivedIdClient: new DerivedIdClient(),
      });
      await service.recordRunStart(runStart);
      await service.recordRunEnd(runEnd);
      await service.recordRunEnd(runEnd);
      const events = await service.findEvents();
      return events.map(event => event.eventType);
    },
  });
}

export async function findRunEndChanges(userId: string) {
  const database = createAppDatabaseClient();
  return database.runAsUser({
    userId,
    run: async transaction => {
      const repository = new ActivityLogRepository({ databaseTransaction: transaction });
      const events = await repository.findEvents(userId);
      return events.flatMap(event => (event.eventType === 'runEnded' ? [event.changes] : []));
    },
  });
}
