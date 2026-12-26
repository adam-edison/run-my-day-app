import { describe, expect, inject, it } from 'vitest';

import { MediaButtonsRepository } from '../../src/media-buttons/media-buttons.repository';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
} from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';

describe('media button settings with PostgreSQL', () => {
  it('keeps the newest action of each button, and the first action of the others', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    const buttons = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = new MediaButtonsRepository({ databaseTransaction: transaction });
        await repository.saveMediaButton(userId, {
          button: 'rewind',
          action: { type: 'pauseForSetTime', lengthSeconds: 600 },
        });
        await repository.saveMediaButton(userId, {
          button: 'nextTrack',
          action: { type: 'skipTask' },
        });
        await repository.saveMediaButton(userId, {
          button: 'nextTrack',
          action: { type: 'stopRun' },
        });
        return repository.findMediaButtons(userId);
      },
    });

    expect(buttons).toEqual({
      playPause: { type: 'pauseOrResume' },
      nextTrack: { type: 'stopRun' },
      previousTrack: { type: 'addTime', lengthSeconds: 60 },
      fastForward: { type: 'skipStep' },
      rewind: { type: 'pauseForSetTime', lengthSeconds: 600 },
    });
  });

  it("finds the first actions when one user's query reads another's buttons", async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new MediaButtonsRepository({ databaseTransaction: transaction }).saveMediaButton(
          otherUserId,
          { button: 'rewind', action: { type: 'stopRun' } }
        ),
    });

    const buttons = await database.runAsUser({
      userId,
      run: transaction =>
        new MediaButtonsRepository({ databaseTransaction: transaction }).findMediaButtons(
          otherUserId
        ),
    });

    expect(buttons.rewind).toEqual({ type: 'doNothing' });
  });

  it('rejects an action saved for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new MediaButtonsRepository({ databaseTransaction: transaction }).saveMediaButton(
            otherUserId,
            { button: 'rewind', action: { type: 'stopRun' } }
          ),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('grants select, insert, update, and delete on the buttons to the app role', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'media_button')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });
});
