import 'varlock/auto-load';

import { createApp } from './app';
import { parseConfig } from './config';
import { createAppContainer } from './container';

const config = parseConfig(process.env);
const container = createAppContainer(config);
const { backupMonitor, databaseClient, loggerClient } = container.cradle;

await databaseClient.checkAppRole();
backupMonitor.start();

const app = createApp(container);

function reportListening(error: Error | undefined): void {
  if (error !== undefined) {
    loggerClient.error(error, 'Run My Day server failed to start');
    process.exitCode = 1;
    return;
  }

  loggerClient.info(`Run My Day server listening on port ${config.port}`);
}

app.listen(config.port, reportListening);
