import { asClass, asValue } from 'awilix';
import type { Express } from 'express';
import { inject, onTestFinished } from 'vitest';

import type { AppConfig } from '../../src/app-config.domain';
import { type AppContainer, createAppContainer } from '../../src/app.container';
import { AuthenticationClientFake } from '../_fakes/authentication/authentication-client.fake';
import { DatabaseClientFake } from '../_fakes/database/database-client.fake';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import type { DatabaseTestSettings } from './database/database.domain';
import type { ImageStorageTestSettings } from './image-storage/image-storage.domain';
import { TEST_CONFIG, toDatabaseTestConfig } from './server-config';

declare module 'vitest' {
  export interface ProvidedContext {
    databaseSettings: DatabaseTestSettings;
    imageStorageSettings: ImageStorageTestSettings;
  }
}

export interface TestAppContainer {
  appContainer: AppContainer;
  databaseClient: DatabaseClientFake;
  loggerClient: LoggerClientFake;
}

export function createTestAppContainer(config: AppConfig = TEST_CONFIG): TestAppContainer {
  const appContainer = createAppContainer(config);
  const databaseClient = new DatabaseClientFake();
  const loggerClient = new LoggerClientFake();
  appContainer.register({
    databaseClient: asValue(databaseClient),
    authenticationClient: asClass(AuthenticationClientFake).singleton(),
    loggerClient: asValue(loggerClient),
  });

  onTestFinished(() => appContainer.dispose());
  return { appContainer, databaseClient, loggerClient };
}

export function createTestApp(config: AppConfig = TEST_CONFIG): Express {
  const { appContainer } = createTestAppContainer(config);
  return appContainer.cradle.appRouter.createApp();
}

export function createDatabaseAppContainer(changedConfig: Partial<AppConfig> = {}): AppContainer {
  const databaseConfig = toDatabaseTestConfig(
    inject('databaseSettings'),
    inject('imageStorageSettings')
  );
  const appContainer = createAppContainer({ ...databaseConfig, ...changedConfig });
  appContainer.register({ loggerClient: asClass(LoggerClientFake).singleton() });

  onTestFinished(() => appContainer.dispose());
  return appContainer;
}
