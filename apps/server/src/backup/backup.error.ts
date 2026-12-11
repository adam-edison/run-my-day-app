import { BACKUP_OVERDUE_HOURS } from './backup.domain';

export class BackupOverdueError extends Error {
  constructor() {
    super(`No database backup has been recorded for ${BACKUP_OVERDUE_HOURS} hours`);
    this.name = 'BackupOverdueError';
  }
}
