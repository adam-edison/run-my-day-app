import 'varlock/auto-load';

import type { AppConfig } from './app-config.domain';
import { readAppConfig } from './app.config';
import { type AppContainer, createAppContainer } from './app.container';
import { DatabaseRoleError } from './database/database.error';

async function main(): Promise<void> {
  const config = readAppConfig();
  const container = createAppContainer(config);
  await startServer(container, config);
}

async function startServer(container: AppContainer, config: AppConfig): Promise<void> {
  try {
    await listenForRequests(container, config);
  } catch (error) {
    await stopAfterStartupFailure(container, error);
  }
}

async function listenForRequests(container: AppContainer, config: AppConfig): Promise<void> {
  const { appRouter, databaseClient } = container.cradle;
  await databaseClient.checkAppRole();

  const app = appRouter.createApp();
  app.listen(config.port, error => reportListening(container, config, error));
}

function reportListening(
  container: AppContainer,
  config: AppConfig,
  error: Error | undefined
): void {
  const { backupMonitorService, calendarBackupCheckService, loggerClient } = container.cradle;

  if (error !== undefined) {
    loggerClient.error(error, 'Run My Day server could not listen on the PORT setting', {
      remedy: 'Stop the other program on that port, or set PORT to a free port.',
    });
    process.exitCode = 1;
    return;
  }

  backupMonitorService.start();
  calendarBackupCheckService.start();
  loggerClient.info('Run My Day server listening', {
    port: config.port,
    webAddress: config.authentication.baseUrl,
  });
}

async function stopAfterStartupFailure(container: AppContainer, error: unknown): Promise<void> {
  reportDatabaseProblem(container, error);
  process.exitCode = 1;
  await container.dispose();
}

function reportDatabaseProblem(container: AppContainer, error: unknown): void {
  const { loggerClient } = container.cradle;

  if (error instanceof DatabaseRoleError) {
    loggerClient.error(error, 'Run My Day server signed in to the database with the wrong role', {
      cause: 'The role is a superuser, bypasses row security, or differs from DATABASE_APP_USER.',
      remedy: 'Set DATABASE_APP_USER and DATABASE_APP_PASSWORD to the login of the app role.',
    });
    return;
  }

  loggerClient.error(error, 'Run My Day server could not reach the database', {
    remedy: 'Start the database with npm run db:start, and check the DATABASE settings.',
  });
}

await main();
