import { describe, expect, it } from 'vitest';

import { type Backup, listBackups, toBackupName } from '../../src/backup/backup-name';
import { listExpiredBackups } from '../../src/backup/backup-retention';

const MILLISECONDS_PER_HOUR = 3_600_000;
const NEWEST_TIME = Date.parse('2026-12-02T23:00:00Z');

function createHourlyBackups(count: number): Backup[] {
  const names = Array.from({ length: count }, (_, index) => {
    const createdAt = new Date(NEWEST_TIME - index * MILLISECONDS_PER_HOUR);
    return toBackupName(createdAt);
  });
  return listBackups(names);
}

function listStoredTimes(backups: Backup[]): string[] {
  const expired = new Set(listExpiredBackups(backups));
  const stored = backups.filter(backup => !expired.has(backup));
  return stored.map(({ createdAt }) => createdAt.toISOString());
}

describe('with 24 hourly backups', () => {
  it('deletes none', () => {
    const backups = createHourlyBackups(24);
    const expired = listExpiredBackups(backups);
    expect(expired).toEqual([]);
  });
});

describe('with 60 days of hourly backups', () => {
  it('stores the last 24 hours', () => {
    const backups = createHourlyBackups(1440);
    const storedTimes = listStoredTimes(backups);
    const newestTimes = backups.slice(0, 24).map(({ createdAt }) => createdAt.toISOString());
    const firstStoredTimes = storedTimes.slice(0, 24);
    expect(firstStoredTimes).toEqual(newestTimes);
  });

  it('stores older daily and weekly backups', () => {
    const backups = createHourlyBackups(1440);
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
