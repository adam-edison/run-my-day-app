import { describe, expect, it } from 'vitest';

import { listExpiredBackups } from '../../src/backup/backup.domain';
import { createHourlyBackups, listStoredTimes } from '../_fixtures/backup/backup-times';

describe('backup retention', () => {
  describe('with 24 hourly backups', () => {
    it('deletes none', () => {
      const backups = createHourlyBackups(24, Date.parse('2026-12-02T23:00:00Z'));
      const expired = listExpiredBackups(backups);

      expect(expired).toEqual([]);
    });
  });

  describe('with 60 days of hourly backups', () => {
    it('stores the last 24 hours', () => {
      const backups = createHourlyBackups(1440, Date.parse('2026-12-02T23:00:00Z'));
      const storedTimes = listStoredTimes(backups);
      const newestTimes = backups.slice(0, 24).map(({ createdAt }) => createdAt.toISOString());
      const firstStoredTimes = storedTimes.slice(0, 24);

      expect(firstStoredTimes).toEqual(newestTimes);
    });

    it('stores older daily and weekly backups', () => {
      const backups = createHourlyBackups(1440, Date.parse('2026-12-02T23:00:00Z'));
      const storedTimes = listStoredTimes(backups);
      const olderTimes = storedTimes.slice(24);

      expect(olderTimes).toEqual([
        '2026-12-01T23:00:00.000Z',
        '2026-11-30T23:00:00.000Z',
        '2026-11-29T23:00:00.000Z',
        '2026-11-28T23:00:00.000Z',
        '2026-11-27T23:00:00.000Z',
        '2026-11-26T23:00:00.000Z',
        '2026-11-22T23:00:00.000Z',
        '2026-11-15T23:00:00.000Z',
      ]);
    });
  });
});
