import { describe, expect, it } from 'vitest';

import {
  DatabaseReadinessClientFake,
  UnreachableDatabaseReadinessClientFake,
} from '../_fakes/database/database-readiness-client.fake';
import {
  runDatabaseWait,
  toFailedUpdateLine,
  toSavedBackupLine,
} from '../_fixtures/database-maintenance/database-maintenance-service';

describe('DatabaseMaintenanceService', () => {
  describe('when the database is not ready at first', () => {
    it('waits and then starts the update', async () => {
      const result = await runDatabaseWait(new DatabaseReadinessClientFake(2));

      expect(result).toEqual({
        checkCount: 3,
        waitedMilliseconds: 4000,
        backupAttemptCount: 1,
        readyFileWriteCount: 1,
        logLines: [
          { level: 'info', message: 'Waiting for the database', details: {} },
          toSavedBackupLine('2026-12-02T15-00-00.000Z'),
          { level: 'info', message: 'Migrated the database', details: {} },
        ],
      });
    });
  });

  describe('when the database is not ready after 5 minutes', () => {
    it('logs the failure and writes no backup', async () => {
      const result = await runDatabaseWait(new UnreachableDatabaseReadinessClientFake());

      expect(result).toEqual({
        checkCount: 151,
        waitedMilliseconds: 300_000,
        backupAttemptCount: 0,
        readyFileWriteCount: 0,
        logLines: [
          { level: 'info', message: 'Waiting for the database', details: {} },
          toFailedUpdateLine(new Error('The database does not accept connections')),
        ],
      });
    });
  });
});
