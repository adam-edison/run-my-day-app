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
import { ActivityLogRepository } from '../../src/activity-log/activity-log.repository';

describe('activity log with PostgreSQL', () => {
  it('shows each user only their own activity log', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const firstUser = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.67' } });
    const secondUser = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.68' } });
    const alice = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(firstUser) });
    const bob = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(secondUser) });
    const first = await alice.post('/api/tasks').send({ title: 'Buy groceries' });
    const second = await bob.post('/api/tasks').send({ title: 'Prep slides' });
    const aliceLog = await alice.get('/api/activity-log');
    const bobLog = await bob.get('/api/activity-log');

    expect([first.status, second.status, aliceLog.status, bobLog.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(aliceLog.body).toEqual([
      {
        id: expect.any(String),
        occurredAt: expect.any(String),
        itemType: 'task',
        itemId: first.body.id,
        eventType: 'added',
        changes: {
          title: { old: null, new: 'Buy groceries' },
          steps: {
            old: null,
            new: [
              {
                id: first.body.steps[0].id,
                title: 'Buy groceries',
                estimateSeconds: 300,
                loopCount: 1,
                waitForDone: false,
              },
            ],
          },
        },
      },
    ]);
    expect(bobLog.body).toEqual([
      {
        id: expect.any(String),
        occurredAt: expect.any(String),
        itemType: 'task',
        itemId: second.body.id,
        eventType: 'added',
        changes: {
          title: { old: null, new: 'Prep slides' },
          steps: {
            old: null,
            new: [
              {
                id: second.body.steps[0].id,
                title: 'Prep slides',
                estimateSeconds: 300,
                loopCount: 1,
                waitForDone: false,
              },
            ],
          },
        },
      },
    ]);
  });

  it('reads back a saved event with its time and its old and new values', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const event = {
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: 'Pay rent', new: 'Pay December rent' } },
    };

    const events = await database.runAsUser({
      userId,
      run: async transaction => {
        const activityLog = new ActivityLogRepository({ databaseTransaction: transaction });
        await activityLog.addEvents([event], userId);
        return activityLog.findEvents(userId);
      },
    });

    expect(events).toEqual([{ ...event, id: expect.any(String) }]);
  });

  it('reads back events with the same time in the order they were written', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const titles = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    const events = titles.slice(1).map((title, index) => ({
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: titles[index] ?? '', new: title } },
    }));

    const savedEvents = await database.runAsUser({
      userId,
      run: async transaction => {
        const activityLog = new ActivityLogRepository({ databaseTransaction: transaction });
        await activityLog.addEvents(events, userId);
        return activityLog.findEvents(userId);
      },
    });

    expect(savedEvents.map(event => 'title' in event.changes && event.changes.title?.new)).toEqual([
      'B',
      'C',
      'D',
      'E',
      'F',
      'G',
      'H',
      'I',
      'J',
    ]);
  });

  it('rejects an activity log insert for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new ActivityLogRepository({ databaseTransaction: transaction }).addEvents(
            [
              {
                occurredAt: '2026-12-10T10:05:00.000Z',
                itemType: 'task',
                itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
                eventType: 'edited',
                changes: { title: { old: 'Pay rent', new: 'Pay December rent' } },
              },
            ],
            otherUserId
          ),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('refuses to write an edit event that changes no field and stores nothing', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const event = {
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: {},
    };

    const write = database.runAsUser({
      userId,
      run: transaction =>
        new ActivityLogRepository({ databaseTransaction: transaction }).addEvents([event], userId),
    });
    await expect(write).rejects.toMatchObject({ name: 'ZodError' });
    const events = await database.runAsUser({
      userId,
      run: transaction =>
        new ActivityLogRepository({ databaseTransaction: transaction }).findEvents(userId),
    });

    expect(events).toEqual([]);
  });

  it('grants select, insert, update, and delete on the activity log to the app role', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'activity_log')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });
});
