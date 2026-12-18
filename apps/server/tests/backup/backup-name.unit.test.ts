import { describe, expect, it } from 'vitest';

import { listBackups, toBackupName } from '../../src/backup/backup.domain';

describe('backup names', () => {
  describe('when a backup is made at 14:00:05.123 UTC', () => {
    it('puts the date and time in the name', () => {
      const createdAt = new Date('2026-12-02T14:00:05.123Z');

      const backupName = toBackupName(createdAt, '51c07f6a-47ff-4ef5-bc9b-8f114473f713');

      expect(backupName).toBe(
        'run-my-day-2026-12-02T14-00-05.123Z-51c07f6a-47ff-4ef5-bc9b-8f114473f713.tar.age'
      );
    });
  });

  describe('when a folder has backups and other files', () => {
    it('lists backups with and without images, newest first', () => {
      const backups = listBackups([
        'run-my-day-2026-12-01T14-00-00.000Z-51c07f6a-47ff-4ef5-bc9b-8f114473f713.dump.age',
        'notes.txt',
        'run-my-day-2026-12-02T14-00-00.000Z-51c07f6a-47ff-4ef5-bc9b-8f114473f713.dump.age.partial',
        'run-my-day-2026-12-02T13-00-00.000Z-51c07f6a-47ff-4ef5-bc9b-8f114473f713.tar.age',
      ]);

      expect(backups).toEqual([
        {
          name: 'run-my-day-2026-12-02T13-00-00.000Z-51c07f6a-47ff-4ef5-bc9b-8f114473f713.tar.age',
          createdAt: new Date('2026-12-02T13:00:00Z'),
        },
        {
          name: 'run-my-day-2026-12-01T14-00-00.000Z-51c07f6a-47ff-4ef5-bc9b-8f114473f713.dump.age',
          createdAt: new Date('2026-12-01T14:00:00Z'),
        },
      ]);
    });
  });
});
