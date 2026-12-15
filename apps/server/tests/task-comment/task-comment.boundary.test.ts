import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { TaskCommentRepository } from '../../src/task-comment/task-comment.repository';

describe('task comments with PostgreSQL', () => {
  it('lists comments newest first, edits one, deletes one, and logs both changes', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.140');
    const task = await client.post('/api/tasks').send({ title: 'Fix sink' });
    const path = `/api/tasks/${task.body.id}/comments`;
    const worn = await client.post(path).send({ text: 'Plumber says the valve is worn' });
    const bought = await client.post(path).send({ text: 'Bought a new valve' });

    const edit = await client
      .patch(`${path}/${worn.body.id}`)
      .send({ text: 'Plumber says the valve is old' });
    const deleted = await client.delete(`${path}/${bought.body.id}`);
    const list = await client.get(path);
    const log = await client.get('/api/activity-log');

    expect([worn.status, bought.status, edit.status, deleted.status]).toEqual([200, 200, 200, 200]);
    expect(list.body).toEqual([{ ...worn.body, text: 'Plumber says the valve is old' }]);
    expect(log.body.filter((event: { itemType: string }) => event.itemType === 'comment')).toEqual([
      expect.objectContaining({
        itemId: worn.body.id,
        eventType: 'edited',
        changes: {
          text: { old: 'Plumber says the valve is worn', new: 'Plumber says the valve is old' },
        },
      }),
      expect.objectContaining({
        itemId: bought.body.id,
        eventType: 'deleted',
        changes: { text: { old: 'Bought a new valve', new: null } },
      }),
    ]);
  });

  it('refuses to read, add, edit, or delete another user’s comments', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.141');
    const other = await signUpAgent(app, '203.0.113.142');
    const task = await owner.post('/api/tasks').send({ title: 'Fix sink' });
    const path = `/api/tasks/${task.body.id}/comments`;
    const comment = await owner.post(path).send({ text: 'Plumber says the valve is worn' });

    const list = await other.get(path);
    const add = await other.post(path).send({ text: 'Taken over' });
    const edit = await other.patch(`${path}/${comment.body.id}`).send({ text: 'Taken over' });
    const deleted = await other.delete(`${path}/${comment.body.id}`);
    const ownerList = await owner.get(path);

    expect([list.status, add.status, edit.status, deleted.status]).toEqual([404, 404, 404, 404]);
    expect(ownerList.body).toEqual([comment.body]);
  });

  it('refuses a comment through another of the owner’s tasks', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.143');
    const sink = await client.post('/api/tasks').send({ title: 'Fix sink' });
    const rent = await client.post('/api/tasks').send({ title: 'Pay rent' });
    const comment = await client
      .post(`/api/tasks/${sink.body.id}/comments`)
      .send({ text: 'Plumber says the valve is worn' });

    const edit = await client
      .patch(`/api/tasks/${rent.body.id}/comments/${comment.body.id}`)
      .send({ text: 'Moved' });

    expect(edit.status).toBe(404);
  });

  it('removes a task’s comments when the task is deleted', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.144');
    const task = await client.post('/api/tasks').send({ title: 'Fix sink' });
    const path = `/api/tasks/${task.body.id}/comments`;
    await client.post(path).send({ text: 'Plumber says the valve is worn' });

    const deleted = await client.delete(`/api/tasks/${task.body.id}`);
    const list = await client.get(path);

    expect([deleted.status, list.status]).toEqual([200, 404]);
  });

  it('rejects a comment insert for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new TaskCommentRepository({ databaseTransaction: transaction }).addComment({
            userId: otherUserId,
            taskId: '0b7e7c2e-3f0f-4d55-9a49-6f1f0e7c2d10',
            text: 'Hi',
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });
});
