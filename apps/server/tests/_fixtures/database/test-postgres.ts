import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';

import { findContainerAddress } from '../container-address';
import type { DatabaseTestSettings, RoleSettings, TestPostgres } from './database.domain';

const POSTGRES_IMAGE = 'postgres:18-alpine';
const DATABASE_PORT = 5432;
const DATABASE_NAME = 'run_my_day';
const ROLE_INIT_FOLDER = resolve(import.meta.dirname, '../../../../../docker/database/init');
const PASSWORD_LENGTH_BYTES = 32;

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
  const stop = stopTestPostgres.bind(undefined, container);
  return { settings, stop };
}

async function stopTestPostgres(container: StartedPostgreSqlContainer): Promise<void> {
  await container.stop();
}

function createRoleSettings(): RoleSettings {
  return {
    DATABASE_OWNER_USER: 'run_my_day_owner',
    DATABASE_OWNER_PASSWORD: createRandomPassword(),
    DATABASE_APP_USER: 'run_my_day_app',
    DATABASE_APP_PASSWORD: createRandomPassword(),
    DATABASE_AUTH_USER: 'run_my_day_auth',
    DATABASE_AUTH_PASSWORD: createRandomPassword(),
  };
}

function createRandomPassword(): string {
  const passwordBytes = randomBytes(PASSWORD_LENGTH_BYTES);
  return passwordBytes.toString('hex');
}

function toDatabaseTestSettings(
  container: StartedPostgreSqlContainer,
  roleSettings: RoleSettings
): DatabaseTestSettings {
  const { host, port } = findContainerAddress(container, DATABASE_PORT);
  return {
    DATABASE_HOST: host,
    DATABASE_PORT: port,
    DATABASE_NAME: container.getDatabase(),
    ...roleSettings,
  };
}
