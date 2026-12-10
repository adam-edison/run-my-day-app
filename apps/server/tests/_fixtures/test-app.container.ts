import { asClass, asValue } from 'awilix';
import type { Express } from 'express';

import type { AppConfig } from '../../src/app-config.domain';
import type { AuthenticationClientInterface } from '../../src/authentication/authentication.domain';
import { type AppContainer, createAppContainer } from '../../src/app.container';
import { AuthenticationClientFake } from '../_fakes/authentication/authentication-client.fake';
import { DatabaseClientFake } from '../_fakes/database/database-client.fake';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { SignedInHealthApiRouter } from './api/signed-in-health-api-router';
import { TEST_CONFIG } from './server-config';

export interface TestAppContainer {
  appContainer: AppContainer;
  databaseClient: DatabaseClientFake;
  loggerClient: LoggerClientFake;
}

interface SignedInHealthTestApp {
  app: Express;
  databaseClient: DatabaseClientFake;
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
  return { appContainer, databaseClient, loggerClient };
}

export function createTestApp(config: AppConfig = TEST_CONFIG): Express {
  const { appContainer } = createTestAppContainer(config);
  return appContainer.cradle.appRouter.createApp();
}

export function createSignedInHealthTestApp(
  authenticationClient: AuthenticationClientInterface
): SignedInHealthTestApp {
  const { appContainer, databaseClient } = createTestAppContainer();
  appContainer.register({
    apiRouter: asClass(SignedInHealthApiRouter).singleton(),
    authenticationClient: asValue(authenticationClient),
  });
  const app = appContainer.cradle.appRouter.createApp();
  return { app, databaseClient };
}
