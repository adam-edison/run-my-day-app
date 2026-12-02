import assert from 'node:assert';

import { asClass } from 'awilix';
import type { Express } from 'express';

import { createApp } from '../../src/app';
import type { ServerConfig } from '../../src/config';
import { createAppContainer, type AppContainer } from '../../src/container';
import { AuthenticationClientFake } from '../_fakes/authentication/authentication-client.fake';
import { DatabaseClientFake } from '../_fakes/database/database-client.fake';
import { LogDestinationFake } from '../_fakes/logging/log-destination.fake';
import { TEST_CONFIG } from './server-config';

export function createTestAppContainer(config: ServerConfig = TEST_CONFIG): AppContainer {
  const appContainer = createAppContainer(config);
  appContainer.register({
    databaseClient: asClass(DatabaseClientFake).singleton(),
    authenticationClient: asClass(AuthenticationClientFake).singleton(),
    logDestination: asClass(LogDestinationFake).singleton(),
  });
  return appContainer;
}

export function createTestApp(config: ServerConfig = TEST_CONFIG): Express {
  const appContainer = createTestAppContainer(config);
  return createApp(appContainer);
}

export function findDatabaseClientFake(appContainer: AppContainer): DatabaseClientFake {
  const { databaseClient } = appContainer.cradle;
  assert(databaseClient instanceof DatabaseClientFake, 'Expected the database client fake');
  return databaseClient;
}

export function findLogLines(appContainer: AppContainer): string[] {
  const { logDestination } = appContainer.cradle;
  assert(logDestination instanceof LogDestinationFake, 'Expected the log destination fake');
  return logDestination.lines;
}
