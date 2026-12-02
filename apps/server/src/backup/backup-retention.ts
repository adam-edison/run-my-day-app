import type { Backup } from './backup-name';

const HOURLY_LIMIT = 24;
const DAILY_LIMIT = 7;
const WEEKLY_LIMIT = 4;
const DAYS_PER_WEEK = 7;
const MILLISECONDS_PER_DAY = 86_400_000;
const FIRST_MONDAY_OFFSET_DAYS = 3;

interface Period {
  backups: Backup[];
  limit: number;
  toPeriod: (backup: Backup) => number;
}

export function listExpiredBackups(backups: Backup[]): Backup[] {
  const hourly = backups.slice(0, HOURLY_LIMIT);
  const daily = listNewestOfEachPeriod({ backups, limit: DAILY_LIMIT, toPeriod: toDay });
  const weekly = listNewestOfEachPeriod({ backups, limit: WEEKLY_LIMIT, toPeriod: toWeek });
  const stored = new Set([...hourly, ...daily, ...weekly]);
  return backups.filter(backup => !stored.has(backup));
}

function listNewestOfEachPeriod({ backups, limit, toPeriod }: Period): Backup[] {
  const newestByPeriod = new Map<number, Backup>();

  backups.forEach(backup => {
    const period = toPeriod(backup);
    const newest = newestByPeriod.get(period) ?? backup;
    newestByPeriod.set(period, newest);
  });

  const newestBackups = [...newestByPeriod.values()];
  return newestBackups.slice(0, limit);
}

function toDay({ createdAt }: Backup): number {
  return Math.floor(createdAt.getTime() / MILLISECONDS_PER_DAY);
}

function toWeek(backup: Backup): number {
  return Math.floor((toDay(backup) + FIRST_MONDAY_OFFSET_DAYS) / DAYS_PER_WEEK);
}
