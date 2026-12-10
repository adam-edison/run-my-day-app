import 'varlock/auto-load';

import { createDatabaseMaintenanceContainer } from '../src/database-maintenance.container';

const { databaseMaintenanceService, sentryClient } = createDatabaseMaintenanceContainer().cradle;
sentryClient.start();
await databaseMaintenanceService.maintainDatabase();
