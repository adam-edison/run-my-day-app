import { sql } from 'drizzle-orm';
import { describe, expect, inject, it } from 'vitest';

import { DefaultSoundRepository } from '../../src/default-sound/default-sound.repository';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
} from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';

describe('the default sound with PostgreSQL', () => {
  it('starts with Correct at 100%', async () => {
    const userId = await createTestUser();

    const saved = await createAppDatabaseClient().runAsUser({
      userId,
      run: transaction =>
        new DefaultSoundRepository({ databaseTransaction: transaction }).findDefaultSound(userId),
    });

    expect(saved).toEqual({ sound: 'correct', volume: 100 });
  });

  it('changes only the volume, and keeps the sound', async () => {
    const userId = await createTestUser();

    const saved = await createAppDatabaseClient().runAsUser({
      userId,
      run: async transaction => {
        const repository = new DefaultSoundRepository({ databaseTransaction: transaction });
        await repository.saveDefaultSound({ sound: 'magic' }, userId);
        await repository.saveDefaultSound({ volume: 30 }, userId);
        return repository.findDefaultSound(userId);
      },
    });

    expect(saved).toEqual({ sound: 'magic', volume: 30 });
  });

  it('starts with Correct when the volume is the first change', async () => {
    const userId = await createTestUser();

    const saved = await createAppDatabaseClient().runAsUser({
      userId,
      run: async transaction => {
        const repository = new DefaultSoundRepository({ databaseTransaction: transaction });
        await repository.saveDefaultSound({ volume: 0 }, userId);
        return repository.findDefaultSound(userId);
      },
    });

    expect(saved).toEqual({ sound: 'correct', volume: 0 });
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

    expect(seen).toEqual({ sound: 'correct', volume: 100 });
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

  it('refuses a volume of 101% in the database', async () => {
    const userId = await createTestUser();

    await expect(
      createAppDatabaseClient().runAsUser({
        userId,
        run: transaction =>
          transaction.execute(
            sql`insert into default_sound (user_id, volume) values (${userId}, 101)`
          ),
      })
    ).rejects.toMatchObject({ cause: { code: '23514' } });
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
