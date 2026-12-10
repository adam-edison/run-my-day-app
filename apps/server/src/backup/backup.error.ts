export class BackupOverdueError extends Error {
  constructor() {
    super('No database backup has been recorded for 2 hours');
    this.name = 'BackupOverdueError';
  }
}
