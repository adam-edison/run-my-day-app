import {
  type Backup,
  listBackups,
  listExpiredBackups,
  toBackupName,
} from '../../../src/backup/backup.domain';

const MILLISECONDS_PER_HOUR = 3_600_000;

export function createHourlyBackups(count: number, newestTime: number): Backup[] {
  const names = Array.from({ length: count }, (_, index) => {
    const createdAt = new Date(newestTime - index * MILLISECONDS_PER_HOUR);
    return toBackupName(createdAt, '51c07f6a-47ff-4ef5-bc9b-8f114473f713');
  });
  return listBackups(names);
}

export function listStoredTimes(backups: Backup[]): string[] {
  const expired = new Set(listExpiredBackups(backups));
  const stored = backups.filter(backup => !expired.has(backup));
  return stored.map(({ createdAt }) => createdAt.toISOString());
}
