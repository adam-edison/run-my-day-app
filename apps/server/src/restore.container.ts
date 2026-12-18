import {
  asClass,
  asFunction,
  asValue,
  type AwilixContainer,
  createContainer,
  InjectionMode,
} from 'awilix';

import type { RestoreConfig } from './app-config.domain';
import { readRestoreConfig } from './app.config';
import type { AgeClient } from './backup/age.client';
import { backupClientRegistrations } from './backup-clients.container';
import type { BackupFolderClient } from './backup/backup-folder.client';
import type { TarClient } from './backup/tar.client';
import { PostgresRestoreClient } from './backup/postgres-restore.client';
import { RestoreService } from './backup/restore.service';
import { ChildProcessClient } from './child-process/child-process.client';
import type { S3ImageStorageClient } from './image-storage/s3-image-storage.client';
import { LoggerClient } from './logging/logger.client';
import type { LogDestination, LoggerClientInterface } from './logging/logging.domain';

interface RestoreServices {
  config: RestoreConfig;
  logDestination: LogDestination;
  loggerClient: LoggerClientInterface;
  childProcessClient: ChildProcessClient;
  postgresRestoreClient: PostgresRestoreClient;
  ageClient: AgeClient;
  archiveClient: TarClient;
  backupFolderClient: BackupFolderClient;
  imageStorageClient: S3ImageStorageClient;
  restoreService: RestoreService;
}

export type RestoreContainer = AwilixContainer<RestoreServices>;

export function createRestoreContainer(): RestoreContainer {
  const container = createContainer<RestoreServices>({
    injectionMode: InjectionMode.PROXY,
    strict: true,
  });

  container.register({
    config: asValue(readRestoreConfig()),
    logDestination: asFunction(LoggerClient.createDestination).singleton(),
    loggerClient: asClass(LoggerClient).singleton(),
    childProcessClient: asClass(ChildProcessClient).singleton(),
    postgresRestoreClient: asClass(PostgresRestoreClient).singleton(),
    ...backupClientRegistrations,
    restoreService: asClass(RestoreService).singleton(),
  });

  return container;
}
