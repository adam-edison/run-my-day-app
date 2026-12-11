import 'varlock/auto-load';

import { readAppConfig } from './app.config';
import { SentryClient } from './monitoring/sentry.client';

function main(): void {
  const config = readAppConfig();
  const sentryClient = new SentryClient({ config });
  sentryClient.start();
}

main();
