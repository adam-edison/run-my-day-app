import { describe, expect, inject, it } from 'vitest';

import { DefaultSoundRepository } from '../../src/default-sound/default-sound.repository';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
} from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';

describe('the default sound with PostgreSQL', () => {
  it('starts with Correct', async () => {
    const userId = await createTestUser();

    const saved = await createAppDatabaseClient().runAsUser({
      userId,
      run: transaction =>
        new DefaultSoundRepository({ databaseTransaction: transaction }).findDefaultSound(userId),
    });

    expect(saved).toEqual({ sound: 'correct' });
  });

  it('keeps the newest picked sound', async () => {
    const userId = await createTestUser();

    const saved = await createAppDatabaseClient().runAsUser({
      userId,
      run: async transaction => {
        const repository = new DefaultSoundRepository({ databaseTransaction: transaction });
        await repository.saveDefaultSound({ sound: 'magic' }, userId);
        await repository.saveDefaultSound({ sound: 'phone' }, userId);
        return repository.findDefaultSound(userId);
      },
    });

    expect(saved).toEqual({ sound: 'phone' });
  });

  it('hides the sound of another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new DefaultSoundRepository({ databaseTransaction: transaction }).saveDefaultSound(
          { sound: 'phone' },
          otherUserId
        ),
    });

    const seen = await database.runAsUser({
      userId,
      run: transaction =>
        new DefaultSoundRepository({ databaseTransaction: transaction }).findDefaultSound(
          otherUserId
        ),
    });

    expect(seen).toEqual({ sound: 'correct' });
  });

  it('refuses a sound saved for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();

    await expect(
      createAppDatabaseClient().runAsUser({
        userId,
        run: transaction =>
          new DefaultSoundRepository({ databaseTransaction: transaction }).saveDefaultSound(
            { sound: 'phone' },
            otherUserId
          ),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('lets the app role read, add, change, and delete a sound', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'default_sound')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });
});
