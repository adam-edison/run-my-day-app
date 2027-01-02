import { describe, expect, inject, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import {
  createAppThatNeedsInvitationCode,
  createSignUp,
  sendSignUp,
} from '../_fixtures/authentication/authentication-app';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { createOwnerDatabaseClient } from '../_fixtures/database/test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';
import { MigratedUserRepository } from '../_repositories/migrated-user.repository';
import { TestInvitationCodeRepository } from '../_repositories/test-invitation-code.repository';

describe('invitation codes with PostgreSQL', () => {
  it('makes a new code valid', async () => {
    const codes = new TestInvitationCodeRepository({ databaseClient: createOwnerDatabaseClient() });

    await codes.addCode('FRESH-1');

    expect(await codes.findCodes('FRESH-1')).toEqual([{ code: 'FRESH-1', isValid: true }]);
  });

  it('refuses a code that differs only in capital letters', async () => {
    const codes = new TestInvitationCodeRepository({ databaseClient: createOwnerDatabaseClient() });
    await codes.addCode('CAPITAL-1');

    await expect(codes.addCode('capital-1')).rejects.toThrow();
  });

  it.each(['MY CODE', 'A&B', ''])('refuses the code "%s"', async code => {
    const codes = new TestInvitationCodeRepository({ databaseClient: createOwnerDatabaseClient() });

    await expect(codes.addCode(code)).rejects.toThrow();
  });

  it('refuses to delete a code that an account used', async () => {
    const codes = new TestInvitationCodeRepository({ databaseClient: createOwnerDatabaseClient() });
    await codes.addCode('USED-1');
    const signUp = { ...createSignUp(), invitationCode: 'USED-1' };
    await sendSignUp(
      {
        app: createAppThatNeedsInvitationCode(),
        headers: { 'X-Forwarded-For': '203.0.113.71' },
      },
      signUp
    );

    await expect(codes.deleteCode('USED-1')).rejects.toThrow();
    expect(await codes.findUsersWithCode(signUp.email)).toEqual([{ name: 'Ada', code: 'USED-1' }]);
  });

  it('lets the authentication role only read codes, and the app role do nothing', async () => {
    const { DATABASE_APP_USER: appRole, DATABASE_AUTH_USER: authRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(authRole, 'invitation_code')).toEqual([
      { privilege: 'SELECT' },
    ]);
    expect(await roles.findTableGrants(appRole, 'invitation_code')).toEqual([]);
  });

  it('keeps a user from before the migration, without a link to a code', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20270103195323_invitation_codes');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new MigratedUserRepository({ databaseClient });
    const codes = new TestInvitationCodeRepository({ databaseClient });

    try {
      await users.insertUser('Ada', 'ada@example.com');
      await migrateTestDatabase(settings);

      expect(await codes.findUsersWithCode('ada@example.com')).toEqual([
        { name: 'Ada', code: null },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
