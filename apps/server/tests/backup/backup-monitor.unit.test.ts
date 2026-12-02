import { describe, expect, it } from 'vitest';

import { createFolderWithFiles } from '../_fixtures/temp-folder';
import { createTestAppContainer, findLogLines } from '../_fixtures/test-app-container';
import { INFO_LOG_CONFIG } from '../_fixtures/server-config';

const NOW = new Date('2026-12-02T16:30:00Z');
const RECENT_BACKUP = 'run-my-day-2026-12-02T16-00-00Z.dump.age';
const OLD_BACKUP = 'run-my-day-2026-12-02T14-00-00Z.dump.age';
const PASSED_STATUS = '{"checkedAt":"2026-12-02T16:00:00Z","failure":null}';
const FAILED_STATUS = '{"checkedAt":"2026-12-02T16:00:00Z","failure":"disk full"}';

async function listReportedProblems(folder: string, checkCount = 1): Promise<string[]> {
  const appContainer = createTestAppContainer(INFO_LOG_CONFIG);
  const { backupMonitor } = appContainer.cradle;
  const checks = Array.from({ length: checkCount });

  for (const _ of checks) {
    await backupMonitor.checkBackups(folder, NOW);
  }

  const logLines = findLogLines(appContainer);
  const logEntries = logLines.map(line => JSON.parse(line));
  return logEntries.map(({ err: { type } }) => type);
}

describe('with a recent backup', () => {
  it('reports nothing', async () => {
    const folder = createFolderWithFiles({
      [RECENT_BACKUP]: 'backup',
      'backup-status.json': PASSED_STATUS,
    });
    const problems = await listReportedProblems(folder);
    expect(problems).toEqual([]);
  });
});

describe('when the last backup failed', () => {
  it('reports the failure', async () => {
    const folder = createFolderWithFiles({
      [RECENT_BACKUP]: 'backup',
      'backup-status.json': FAILED_STATUS,
    });
    const problems = await listReportedProblems(folder);
    expect(problems).toEqual(['BackupFailedError']);
  });

  it('reports the failure once', async () => {
    const folder = createFolderWithFiles({
      [RECENT_BACKUP]: 'backup',
      'backup-status.json': FAILED_STATUS,
    });
    const problems = await listReportedProblems(folder, 2);
    expect(problems).toEqual(['BackupFailedError']);
  });
});

describe('with no new backup for 2 hours', () => {
  it('reports an overdue backup', async () => {
    const folder = createFolderWithFiles({
      [OLD_BACKUP]: 'backup',
      'backup-status.json': PASSED_STATUS,
    });
    const problems = await listReportedProblems(folder);
    expect(problems).toEqual(['BackupOverdueError']);
  });
});

describe('when the backup folder does not exist', () => {
  it('reports the folder', async () => {
    const problems = await listReportedProblems('/missing-backup-folder');
    expect(problems).toEqual(['BackupFolderError']);
  });
});
