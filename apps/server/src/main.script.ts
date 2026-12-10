import 'varlock/auto-load';

import { readAppConfig } from './app.config';
import { createAppContainer } from './app.container';
import { DatabaseRoleError } from './database/database.error';

const config = readAppConfig();
const container = createAppContainer(config);
const { appRouter, backupMonitorService, databaseClient, loggerClient } = container.cradle;

function reportListening(error: Error | undefined): void {
  if (error !== undefined) {
    loggerClient.error(
      error,
      'Run My Day server could not listen on the PORT setting. Stop the other program on that port, or set PORT to a free port.'
    );
    process.exitCode = 1;
    return;
  }

  backupMonitorService.start();
  loggerClient.info('Run My Day server listening', { port: config.port });
}

function reportDatabaseProblem(error: unknown): void {
  if (error instanceof DatabaseRoleError) {
    loggerClient.error(
      error,
      'Run My Day server signed in to the database as a superuser, a role that bypasses row security, or a role other than DATABASE_APP_USER. Set DATABASE_APP_USER and DATABASE_APP_PASSWORD to the login of the app role.'
    );
    return;
  }

  loggerClient.error(
    error,
    'Run My Day server could not reach the database. Start the database with npm run db:start, and check the DATABASE settings.'
  );
}

try {
  await databaseClient.checkAppRole();
  const app = appRouter.createApp();
  app.listen(config.port, reportListening);
} catch (error) {
  reportDatabaseProblem(error);
  process.exitCode = 1;
  await container.dispose();
}
