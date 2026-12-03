import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';

import {
  createRoleSettings,
  DATABASE_NAME,
  type DatabaseTestSettings,
  ROLE_INIT_FOLDER,
  type RoleSettings,
  type TestPostgres,
} from './database-test-settings';

const POSTGRES_IMAGE = 'postgres:18-alpine';

export async function startTestPostgres(): Promise<TestPostgres> {
  const roleSettings = createRoleSettings();
  const container = await new PostgreSqlContainer(POSTGRES_IMAGE)
    .withDatabase(DATABASE_NAME)
    .withUsername(roleSettings.DATABASE_OWNER_USER)
    .withPassword(roleSettings.DATABASE_OWNER_PASSWORD)
    .withEnvironment(roleSettings)
    .withCopyDirectoriesToContainer([
      { source: ROLE_INIT_FOLDER, target: '/docker-entrypoint-initdb.d' },
    ])
    .start();
  const settings = toDatabaseTestSettings(container, roleSettings);
  const stop = async (): Promise<void> => {
    await container.stop();
  };
  return { settings, stop };
}

function toDatabaseTestSettings(
  container: StartedPostgreSqlContainer,
  roleSettings: RoleSettings
): DatabaseTestSettings {
  const port = container.getPort();
  return {
    DATABASE_HOST: container.getHost(),
    DATABASE_PORT: String(port),
    DATABASE_NAME: container.getDatabase(),
    ...roleSettings,
  };
}
