const BACKUP_NAME_PATTERN = /^run-my-day-(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})Z\.dump\.age$/;

export interface Backup {
  name: string;
  createdAt: Date;
}

export function toBackupName(createdAt: Date): string {
  const [dateAndTime = ''] = createdAt.toISOString().split('.');
  const fileSafeTime = dateAndTime.replaceAll(':', '-');
  return `run-my-day-${fileSafeTime}Z.dump.age`;
}

export function listBackups(fileNames: string[]): Backup[] {
  const backups = fileNames.flatMap(toBackups);
  return backups.sort((first, second) => second.createdAt.getTime() - first.createdAt.getTime());
}

function toBackups(name: string): Backup[] {
  const match = BACKUP_NAME_PATTERN.exec(name);

  if (match === null) {
    return [];
  }

  const [, date, hours, minutes, seconds] = match;
  const createdAt = new Date(`${date}T${hours}:${minutes}:${seconds}Z`);
  return [{ name, createdAt }];
}
