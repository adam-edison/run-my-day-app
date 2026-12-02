import { describe, expect, it } from 'vitest';

import { listBackups, toBackupName } from '../../src/backup/backup-name';

describe('when a backup is made at 14:00 UTC', () => {
  it('puts the date and time in the name', () => {
    const createdAt = new Date('2026-12-02T14:00:05.123Z');
    const backupName = toBackupName(createdAt);
    expect(backupName).toBe('run-my-day-2026-12-02T14-00-05Z.dump.age');
  });
});

describe('when a folder has backups and other files', () => {
  it('lists only backups, newest first', () => {
    const backups = listBackups([
      'run-my-day-2026-12-01T14-00-00Z.dump.age',
      'notes.txt',
      'run-my-day-2026-12-02T14-00-00Z.dump.age.partial',
      'run-my-day-2026-12-02T13-00-00Z.dump.age',
    ]);
    expect(backups).toEqual([
      {
        name: 'run-my-day-2026-12-02T13-00-00Z.dump.age',
        createdAt: new Date('2026-12-02T13:00:00Z'),
      },
      {
        name: 'run-my-day-2026-12-01T14-00-00Z.dump.age',
        createdAt: new Date('2026-12-01T14:00:00Z'),
      },
    ]);
  });
});
