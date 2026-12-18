import { asClass, asFunction } from 'awilix';

import { OrpcClient } from './api/orpc.client';
import type { AppContainer } from './app.container';
import { BetterAuthClient } from './authentication/better-auth.client';
import { ClientAddressClient } from './client-address/client-address.client';
import { ClockClient } from './clock/clock.client';
import { DatabaseClient } from './database/database.client';
import { DatabasePoolClient } from './database/database-pool.client';
import { S3ImageStorageClient } from './image-storage/s3-image-storage.client';
import { LoggerClient } from './logging/logger.client';
import { ImageIdClient } from './task-image/image-id.client';

export function addAppClients(container: AppContainer): void {
  container.register({
    logDestination: asFunction(LoggerClient.createDestination).singleton(),
    loggerClient: asClass(LoggerClient).singleton(),
    orpcClient: asClass(OrpcClient).singleton(),
    clientAddressClient: asClass(ClientAddressClient).singleton(),
    clockClient: asClass(ClockClient).singleton(),
    imageIdClient: asClass(ImageIdClient).singleton(),
    databasePoolClient: asClass(DatabasePoolClient).singleton(),
    databaseClient: asClass(DatabaseClient)
      .singleton()
      .disposer(databaseClient => databaseClient.close()),
    authenticationClient: asClass(BetterAuthClient)
      .singleton()
      .disposer(authenticationClient => authenticationClient.close()),
    imageStorageClient: asClass(S3ImageStorageClient)
      .singleton()
      .disposer(imageStorageClient => imageStorageClient.close()),
  });
}
