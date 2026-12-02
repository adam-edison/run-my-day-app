import { onTestFinished } from 'vitest';

import type { ServerConfig } from '../../src/config';
import { type AppContainer, createAppContainer } from '../../src/container';
import { readDatabaseConfig } from './database/test-database';

export function createDatabaseAppContainer(
  config: ServerConfig = readDatabaseConfig()
): AppContainer {
  const appContainer = createAppContainer(config);
  onTestFinished(() => appContainer.dispose());
  return appContainer;
}
