import { asClass, asFunction, asValue, createContainer, InjectionMode } from 'awilix';

import type { RestoreConfig } from './app-config.domain';
import { readRestoreConfig } from './app.config';
import { AgeClient } from './backup/age.client';
import { BackupFolderClient } from './backup/backup-folder.client';
import { PostgresDumpClient } from './backup/postgres-dump.client';
import { RestoreService } from './backup/restore.service';
import { ChildProcessClient } from './child-process/child-process.client';
import { createLogDestination, LoggerClient } from './logging/logger.client';
import type { LogDestination, LoggerClientInterface } from './logging/logging.domain';

interface RestoreServices {
  config: RestoreConfig;
  logDestination: LogDestination;
  loggerClient: LoggerClientInterface;
  childProcessClient: ChildProcessClient;
  postgresDumpClient: PostgresDumpClient;
  ageClient: AgeClient;
  backupFolderClient: BackupFolderClient;
  restoreService: RestoreService;
}

export function createRestoreContainer() {
  const container = createContainer<RestoreServices>({
    injectionMode: InjectionMode.PROXY,
    strict: true,
  });

  container.register({
    config: asValue(readRestoreConfig()),
    logDestination: asFunction(createLogDestination).singleton(),
    loggerClient: asClass(LoggerClient).singleton(),
    childProcessClient: asClass(ChildProcessClient).singleton(),
    postgresDumpClient: asClass(PostgresDumpClient).singleton(),
    ageClient: asClass(AgeClient).singleton(),
    backupFolderClient: asClass(BackupFolderClient).singleton(),
    restoreService: asClass(RestoreService).singleton(),
  });

  return container;
}
