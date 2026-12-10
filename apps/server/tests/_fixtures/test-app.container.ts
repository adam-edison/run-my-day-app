import { asValue } from 'awilix';
import type { Express } from 'express';

import type { AppConfig } from '../../src/app-config.domain';
import { type AppContainer, createAppContainer } from '../../src/app.container';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { TEST_CONFIG } from './server-config';

export interface TestAppContainer {
  appContainer: AppContainer;
  loggerClient: LoggerClientFake;
}

export function createTestAppContainer(config: AppConfig = TEST_CONFIG): TestAppContainer {
  const appContainer = createAppContainer(config);
  const loggerClient = new LoggerClientFake();
  appContainer.register({ loggerClient: asValue(loggerClient) });
  return { appContainer, loggerClient };
}

export function createTestApp(config: AppConfig = TEST_CONFIG): Express {
  const { appContainer } = createTestAppContainer(config);
  return appContainer.cradle.appRouter.createApp();
}
