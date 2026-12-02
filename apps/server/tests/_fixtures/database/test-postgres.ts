import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';

export const POSTGRES_IMAGE = 'postgres:18-alpine';

const ROLE_INIT_FOLDER = resolve(import.meta.dirname, '../../../../../docker/database/init');

export interface DatabaseTestSettings {
  DATABASE_HOST: string;
  DATABASE_PORT: string;
  DATABASE_NAME: string;
  DATABASE_OWNER_USER: string;
  DATABASE_OWNER_PASSWORD: string;
  DATABASE_APP_USER: string;
  DATABASE_APP_PASSWORD: string;
  DATABASE_AUTH_USER: string;
  DATABASE_AUTH_PASSWORD: string;
}

export interface TestPostgres {
  container: StartedPostgreSqlContainer;
  settings: DatabaseTestSettings;
}

export async function startTestPostgres(): Promise<TestPostgres> {
  const roleSettings = createRoleSettings();
  const container = await new PostgreSqlContainer(POSTGRES_IMAGE)
    .withDatabase('run_my_day')
    .withUsername(roleSettings.DATABASE_OWNER_USER)
    .withPassword(roleSettings.DATABASE_OWNER_PASSWORD)
    .withEnvironment(roleSettings)
    .withCopyDirectoriesToContainer([
      { source: ROLE_INIT_FOLDER, target: '/docker-entrypoint-initdb.d' },
    ])
    .start();
  const settings = toDatabaseTestSettings(container, roleSettings);
  return { container, settings };
}

export async function stopTestPostgres({ container }: TestPostgres): Promise<void> {
  await container.stop();
}

type RoleSettings = Omit<DatabaseTestSettings, 'DATABASE_HOST' | 'DATABASE_PORT' | 'DATABASE_NAME'>;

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

function createRandomPassword(): string {
  const passwordLengthBytes = 32;
  const passwordBytes = randomBytes(passwordLengthBytes);
  return passwordBytes.toString('hex');
}
