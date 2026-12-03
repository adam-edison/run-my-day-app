import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

export const DATABASE_NAME = 'run_my_day';

export const ROLE_INIT_FOLDER = resolve(import.meta.dirname, '../../../../../docker/database/init');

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
  settings: DatabaseTestSettings;
  stop: () => Promise<void>;
}

export type RoleSettings = Omit<
  DatabaseTestSettings,
  'DATABASE_HOST' | 'DATABASE_PORT' | 'DATABASE_NAME'
>;

export function createRoleSettings(): RoleSettings {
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
  const passwordLengthBytes = 32;
  const passwordBytes = randomBytes(passwordLengthBytes);
  return passwordBytes.toString('hex');
}
