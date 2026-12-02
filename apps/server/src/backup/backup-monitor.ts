import { readdir } from 'node:fs/promises';

import type { ServerConfig } from '../config';
import type { LoggerClient } from '../logging/logger.client';
import { listBackups } from './backup-name';
import { BackupFailedError, BackupFolderError, BackupOverdueError } from './backup-problem';
import { readBackupStatus } from './backup-status';

const CHECK_INTERVAL_MILLISECONDS = 300_000;
const OLDEST_BACKUP_MILLISECONDS = 7_200_000;

interface BackupMonitorInput {
  config: ServerConfig;
  loggerClient: LoggerClient;
}

export class BackupMonitor {
  private readonly directory: string | undefined;
  private readonly loggerClient: LoggerClient;
  private lastProblemName = '';

  constructor({ config, loggerClient }: BackupMonitorInput) {
    this.directory = config.backupDirectory;
    this.loggerClient = loggerClient;
  }

  start(): void {
    const { directory } = this;

    if (directory === undefined) {
      return;
    }

    const checkBackups = () => void this.checkBackups(directory, new Date());
    setInterval(checkBackups, CHECK_INTERVAL_MILLISECONDS).unref();
  }

  async checkBackups(directory: string, now: Date): Promise<void> {
    const [problem] = await findBackupProblems(directory, now);
    const problemName = problem?.name ?? '';
    const isNewProblem = problemName !== '' && problemName !== this.lastProblemName;
    this.lastProblemName = problemName;

    if (isNewProblem) {
      this.loggerClient.error(problem, 'Database backup problem');
    }
  }
}

async function findBackupProblems(directory: string, now: Date): Promise<Error[]> {
  try {
    const failedProblems = await findFailedBackup(directory);
    const overdueProblems = await findOverdueBackup(directory, now);
    return [...failedProblems, ...overdueProblems];
  } catch (error) {
    return [new BackupFolderError(String(error))];
  }
}

async function findFailedBackup(directory: string): Promise<Error[]> {
  const { failure } = await readBackupStatus(directory);

  if (failure === null) {
    return [];
  }

  return [new BackupFailedError(failure)];
}

async function findOverdueBackup(directory: string, now: Date): Promise<Error[]> {
  const fileNames = await readdir(directory);
  const [newest] = listBackups(fileNames);
  const newestTime = newest?.createdAt.getTime() ?? 0;
  const age = now.getTime() - newestTime;

  if (age <= OLDEST_BACKUP_MILLISECONDS) {
    return [];
  }

  return [new BackupOverdueError()];
}
