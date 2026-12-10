import 'varlock/auto-load';

import { readAppConfig } from './app.config';
import { createAppContainer } from './app.container';

const config = readAppConfig();
const container = createAppContainer(config);
const { appRouter, loggerClient } = container.cradle;
const app = appRouter.createApp();

function reportListening(error: Error | undefined): void {
  if (error !== undefined) {
    loggerClient.error(
      error,
      'Run My Day server could not listen on the PORT setting. Stop the other program on that port, or set PORT to a free port.'
    );
    process.exitCode = 1;
    return;
  }

  loggerClient.info('Run My Day server listening', { port: config.port });
}

app.listen(config.port, reportListening);
