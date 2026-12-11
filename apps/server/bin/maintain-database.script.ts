import 'varlock/auto-load';

import { createDatabaseMaintenanceContainer } from '../src/database-maintenance.container';

async function main(): Promise<void> {
  const { databaseMaintenanceService, sentryClient } = createDatabaseMaintenanceContainer().cradle;
  sentryClient.start();
  await databaseMaintenanceService.maintainDatabase();
}

await main();
