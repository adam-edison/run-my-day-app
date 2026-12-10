import { describe, expect, it } from 'vitest';

import { FAKE_BACKUP } from '../_fakes/backup/backup-service.fake';
import {
  DatabaseReadinessClientFake,
  UNREACHABLE_DATABASE,
  UnreachableDatabaseReadinessClientFake,
} from '../_fakes/database/database-readiness-client.fake';
import {
  runDatabaseWait,
  toFailedUpdateLine,
} from '../_fixtures/database-maintenance/database-maintenance-service';

const WAITING_LINE = { level: 'info', message: 'Waiting for the database', details: {} };
const UPDATE_LINES = [
  { level: 'info', message: 'Saved the backup', details: { backupName: FAKE_BACKUP.name } },
  { level: 'info', message: 'Migrated the database', details: {} },
];

describe('DatabaseMaintenanceService', () => {
  describe('when the database is not ready at first', () => {
    it('waits and then starts the update', async () => {
      const result = await runDatabaseWait(new DatabaseReadinessClientFake(2));
      expect(result).toEqual({
        checkCount: 3,
        waitedMilliseconds: 4000,
        backupAttemptCount: 1,
        readyFileWriteCount: 1,
        logLines: [WAITING_LINE, ...UPDATE_LINES],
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
        logLines: [WAITING_LINE, toFailedUpdateLine(UNREACHABLE_DATABASE)],
      });
    });
  });
});
