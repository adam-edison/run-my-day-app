import { describe, expect, it } from 'vitest';

import { parseMigrationDatabaseUrl } from '../../src/database/database-settings';
import { REQUIRED_ENV } from '../_fixtures/server-config';

const ownerEnv = {
  ...REQUIRED_ENV,
  DATABASE_OWNER_USER: 'run_my_day_owner',
  DATABASE_OWNER_PASSWORD: 'owner-password',
};

describe('with the owner settings', () => {
  it('connects as the owner with role settings', () => {
    const url = new URL(parseMigrationDatabaseUrl(ownerEnv));
    expect({
      user: url.username,
      options: url.searchParams.get('options'),
    }).toEqual({
      user: 'run_my_day_owner',
      options: '-c migration.app_role=run_my_day_app -c migration.auth_role=run_my_day_auth',
    });
  });
});

describe('without the owner settings', () => {
  it('reports both owner settings', () => {
    const parseWithoutOwner = () => parseMigrationDatabaseUrl(REQUIRED_ENV);
    expect(parseWithoutOwner).toThrow(/DATABASE_OWNER_USER[\s\S]*DATABASE_OWNER_PASSWORD/);
  });
});
