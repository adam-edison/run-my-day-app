import {
  type AwilixContainer,
  asClass,
  asFunction,
  asValue,
  createContainer,
  InjectionMode,
} from 'awilix';

import type { DatabaseMaintenanceConfig } from './app-config.domain';
import { readDatabaseMaintenanceConfig } from './app.config';
import { AgeClient } from './backup/age.client';
import { BackupService } from './backup/backup.service';
import { BackupFolderClient } from './backup/backup-folder.client';
import { BackupStatusRepository } from './backup/backup-status.repository';
import { PostgresDumpClient } from './backup/postgres-dump.client';
import { ChildProcessClient } from './child-process/child-process.client';
import { ClockClient } from './clock/clock.client';
import type { MaintenanceClockClientInterface } from './clock/clock.domain';
import { DatabaseMaintenanceService } from './database-maintenance/database-maintenance.service';
import { ReadyFileClient } from './database-maintenance/ready-file.client';
import { DatabaseMigrationClient } from './database/database-migration.client';
import { DatabasePoolClient } from './database/database-pool.client';
import {
  createDatabaseUrl,
  type DatabaseHandle,
  type DatabasePoolClientInterface,
} from './database/database.domain';
import { PostgresReadinessClient } from './database/postgres-readiness.client';
import { LoggerClient } from './logging/logger.client';
import type { LogDestination, LoggerClientInterface } from './logging/logging.domain';
import { SentryClient } from './monitoring/sentry.client';

interface DatabaseMaintenanceServices {
  config: DatabaseMaintenanceConfig;
  logDestination: LogDestination;
  loggerClient: LoggerClientInterface;
  sentryClient: SentryClient;
  childProcessClient: ChildProcessClient;
  clockClient: MaintenanceClockClientInterface;
  postgresDumpClient: PostgresDumpClient;
  ageClient: AgeClient;
  backupFolderClient: BackupFolderClient;
  readyFileClient: ReadyFileClient;
  databaseMigrationClient: DatabaseMigrationClient;
  databaseReadinessClient: PostgresReadinessClient;
  databasePoolClient: DatabasePoolClientInterface;
  databaseClient: DatabaseHandle;
  backupStatusRepository: BackupStatusRepository;
  backupService: BackupService;
  databaseMaintenanceService: DatabaseMaintenanceService;
}

export type DatabaseMaintenanceContainer = AwilixContainer<DatabaseMaintenanceServices>;

export function createDatabaseMaintenanceContainer(): DatabaseMaintenanceContainer {
  const container = createContainer<DatabaseMaintenanceServices>({
    injectionMode: InjectionMode.PROXY,
    strict: true,
  });

  container.register({ config: asValue(readDatabaseMaintenanceConfig()) });

  addClients(container);
  addRepositories(container);
  addServices(container);

  return container;
}

function addClients(container: DatabaseMaintenanceContainer): void {
  container.register({
    logDestination: asFunction(LoggerClient.createDestination).singleton(),
    loggerClient: asClass(LoggerClient).singleton(),
    sentryClient: asClass(SentryClient).singleton(),
    childProcessClient: asClass(ChildProcessClient).singleton(),
    clockClient: asClass(ClockClient).singleton(),
    postgresDumpClient: asClass(PostgresDumpClient).singleton(),
    ageClient: asClass(AgeClient).singleton(),
    backupFolderClient: asClass(BackupFolderClient).singleton(),
    readyFileClient: asClass(ReadyFileClient).singleton(),
    databaseMigrationClient: asClass(DatabaseMigrationClient).singleton(),
    databaseReadinessClient: asClass(PostgresReadinessClient).singleton(),
    databasePoolClient: asClass(DatabasePoolClient).singleton(),
    databaseClient: asFunction(openOwnerDatabase)
      .singleton()
      .disposer(databaseClient => databaseClient.close()),
  });
}

function openOwnerDatabase({
  config,
  databasePoolClient,
}: Pick<DatabaseMaintenanceServices, 'config' | 'databasePoolClient'>): DatabaseHandle {
  const { owner, timeoutMilliseconds } = config.database;
  return databasePoolClient.openDatabase({ url: createDatabaseUrl(owner), timeoutMilliseconds });
}

function addRepositories(container: DatabaseMaintenanceContainer): void {
  container.register({
    backupStatusRepository: asClass(BackupStatusRepository).singleton(),
  });
}

function addServices(container: DatabaseMaintenanceContainer): void {
  container.register({
    backupService: asClass(BackupService).singleton(),
    databaseMaintenanceService: asClass(DatabaseMaintenanceService).singleton(),
  });
}
