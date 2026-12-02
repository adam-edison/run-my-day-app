export class BackupFailedError extends Error {
  constructor(failure: string) {
    super(`The last database backup failed: ${failure}`);
    this.name = 'BackupFailedError';
  }
}

export class BackupOverdueError extends Error {
  constructor() {
    super('No new database backup exists for 2 hours');
    this.name = 'BackupOverdueError';
  }
}

export class BackupFolderError extends Error {
  constructor(failure: string) {
    super(`The backup folder cannot be read: ${failure}`);
    this.name = 'BackupFolderError';
  }
}
