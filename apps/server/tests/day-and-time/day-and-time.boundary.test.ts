import request from 'supertest';
import { describe, expect, inject, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
} from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';
import { DayAndTimeRepository } from '../../src/day-and-time/day-and-time.repository';

describe('day and time settings with PostgreSQL', () => {
  it('reads back every saved version in the order they took effect', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const later = {
      effectiveFrom: '2026-12-16T03:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed' as const,
      timeZone: 'America/Los_Angeles',
      firstDayOfWeek: 'sunday' as const,
    };
    const earlier = {
      effectiveFrom: '2026-12-15T19:00:00.000Z',
      dayStartsAt: '06:30',
      timeZoneMode: 'fixed' as const,
      timeZone: 'America/New_York',
      firstDayOfWeek: 'monday' as const,
    };

    const history = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = new DayAndTimeRepository({ databaseTransaction: transaction });
        await repository.addVersion({ ...later, userId });
        await repository.addVersion({ ...earlier, userId });
        return repository.findHistory(userId);
      },
    });

    expect(history).toEqual([earlier, later]);
  });

  it('reads a stored Europe/Kiev back as Europe/Kyiv', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    const history = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = new DayAndTimeRepository({ databaseTransaction: transaction });
        await repository.addVersion({
          effectiveFrom: '2026-12-15T19:00:00.000Z',
          dayStartsAt: '04:00',
          timeZoneMode: 'fixed' as const,
          timeZone: 'Europe/Kiev',
          firstDayOfWeek: 'monday',
          userId,
        });
        return repository.findHistory(userId);
      },
    });

    expect(history).toEqual([
      {
        effectiveFrom: '2026-12-15T19:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed' as const,
        timeZone: 'Europe/Kyiv',
        firstDayOfWeek: 'monday',
      },
    ]);
  });

  it('shows each user only their own settings', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const firstUser = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.71' } });
    const secondUser = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.72' } });
    const alice = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(firstUser) });
    const bob = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(secondUser) });
    const save = await alice.put('/api/settings/day-and-time').send({
      dayStartsAt: '05:00',
      timeZoneMode: 'fixed' as const,
      timeZone: 'Europe/Kiev',
      firstDayOfWeek: 'monday',
    });
    const aliceHistory = await alice.get('/api/settings/day-and-time');
    const bobHistory = await bob.get('/api/settings/day-and-time');

    expect([save.status, aliceHistory.status, bobHistory.status]).toEqual([200, 200, 200]);
    expect(aliceHistory.body).toEqual([
      {
        effectiveFrom: expect.any(String),
        dayStartsAt: '05:00',
        timeZoneMode: 'fixed' as const,
        timeZone: 'Europe/Kyiv',
        firstDayOfWeek: 'monday',
      },
    ]);
    expect(bobHistory.body).toEqual([]);
  });

  it('rejects settings saved for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new DayAndTimeRepository({ databaseTransaction: transaction }).addVersion({
            effectiveFrom: '2026-12-15T19:00:00.000Z',
            dayStartsAt: '04:00',
            timeZoneMode: 'fixed' as const,
            timeZone: 'America/New_York',
            firstDayOfWeek: 'monday',
            userId: otherUserId,
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('grants select, insert, update, and delete on the settings to the app role', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'day_and_time_settings')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });
});
