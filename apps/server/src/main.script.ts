import 'varlock/auto-load';

import { readAppConfig } from './app.config';
import { createAppContainer } from './app.container';

const config = readAppConfig();
const container = createAppContainer(config);
const { appRouter, loggerClient } = container.cradle;
const app = appRouter.createApp();

function reportListening(error: Error | undefined): void {
  if (error !== undefined) {
    loggerClient.error(error, 'Run My Day server failed to start');
    process.exitCode = 1;
    return;
  }

  loggerClient.info(`Run My Day server listening on port ${config.port}`);
}

app.listen(config.port, reportListening);
