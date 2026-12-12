import request from 'supertest';
import { describe, expect, inject, it } from 'vitest';

import { readSessionCookie, sendSignUp } from '../_fixtures/authentication/authentication-app';
import { createOwnerDatabaseClient } from '../_fixtures/database/test-database';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';

describe('step groups with PostgreSQL', () => {
  it('saves the Tabata task with Round nested in Set, reads it back, and removes a group', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.85' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Tabata' });
    const path = '/api/tasks/' + create.body.id;
    const grouped = await client.patch(path).send({
      title: 'Tabata',
      steps: [
        { id: create.body.steps[0].id, title: 'Work', estimateSeconds: 20, groupKey: 'round' },
        { title: 'Rest', estimateSeconds: 10, groupKey: 'round' },
        { title: 'Set break', estimateSeconds: 60, groupKey: 'set' },
      ],
      groups: [
        { key: 'set', title: 'Set', loopCount: 3, parentKey: null },
        { key: 'round', title: 'Round', loopCount: 8, parentKey: 'set' },
      ],
    });
    const afterGrouping = await client.get(path);
    const [set, round] = afterGrouping.body.groups;
    const [work, rest, setBreak] = afterGrouping.body.steps;
    const ungrouped = await client.patch(path).send({
      title: 'Tabata',
      steps: [
        { id: work.id, title: 'Work', estimateSeconds: 20, groupKey: set.id },
        { id: rest.id, title: 'Rest', estimateSeconds: 10, groupKey: set.id },
        { id: setBreak.id, title: 'Set break', estimateSeconds: 60, groupKey: set.id },
      ],
      groups: [{ id: set.id, key: set.id, title: 'Set', loopCount: 3, parentKey: null }],
    });
    const afterUngrouping = await client.get(path);

    expect([grouped.status, afterGrouping.status, ungrouped.status]).toEqual([200, 200, 200]);
    expect(afterGrouping.body.groups).toEqual([
      { id: expect.any(String), title: 'Set', loopCount: 3, parentGroupId: null },
      { id: expect.any(String), title: 'Round', loopCount: 8, parentGroupId: set.id },
    ]);
    expect(afterGrouping.body.steps.map((step: { groupId: string }) => step.groupId)).toEqual([
      round.id,
      round.id,
      set.id,
    ]);
    expect(afterUngrouping.body.groups).toEqual([
      { id: set.id, title: 'Set', loopCount: 3, parentGroupId: null },
    ]);
    expect(afterUngrouping.body.steps.map((step: { groupId: string }) => step.groupId)).toEqual([
      set.id,
      set.id,
      set.id,
    ]);
  });

  it('deletes a task with nested groups', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.86' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Tabata' });
    const path = '/api/tasks/' + create.body.id;
    const grouped = await client.patch(path).send({
      title: 'Tabata',
      steps: [
        { id: create.body.steps[0].id, title: 'Work', estimateSeconds: 20, groupKey: 'round' },
      ],
      groups: [
        { key: 'set', title: 'Set', loopCount: 3, parentKey: null },
        { key: 'round', title: 'Round', loopCount: 8, parentKey: 'set' },
      ],
    });
    const deleted = await client.delete(path);
    const afterDelete = await client.get(path);

    expect([grouped.status, deleted.status, afterDelete.status]).toEqual([200, 200, 404]);
  });

  it('grants select, insert, update, and delete on step groups to the app role', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'step_group')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });
});
