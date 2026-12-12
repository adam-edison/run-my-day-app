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
import { StepGroupRepository } from '../../src/task/step-group.repository';
import { TaskRepository } from '../../src/task/task.repository';
import { TaskCommentRepository } from '../../src/task-comment/task-comment.repository';

describe('task comments with PostgreSQL', () => {
  it('lets the owner add, edit, and delete comments and lists them newest first', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.80' } });
    const client = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(signUp) });
    const create = await client.post('/api/tasks').send({ title: 'Fix sink' });
    const path = '/api/tasks/' + create.body.id + '/comments';

    const first = await client.post(path).send({ text: 'Called the plumber' });
    const second = await client.post(path).send({ text: 'Wrong number' });
    const edit = await client
      .patch(path + '/' + first.body.id)
      .send({ text: 'Plumber comes Friday' });
    const deleted = await client.delete(path + '/' + second.body.id);
    const third = await client.post(path).send({ text: 'Bought a new tap' });
    const list = await client.get(path);

    expect([first.status, second.status, edit.status, deleted.status, third.status]).toEqual([
      200, 200, 200, 200, 200,
    ]);
    expect(list.body).toEqual([third.body, { ...first.body, text: 'Plumber comes Friday' }]);
  });

  it('refuses to read, edit, or delete another user’s comments and leaves them unchanged', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const ownerSession = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.81' } });
    const otherSession = await sendSignUp({ app, headers: { 'X-Forwarded-For': '203.0.113.82' } });
    const owner = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(ownerSession) });
    const other = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(otherSession) });
    const create = await owner.post('/api/tasks').send({ title: 'Pay rent' });
    const path = '/api/tasks/' + create.body.id + '/comments';
    const add = await owner.post(path).send({ text: 'Rent is due Friday' });
    const commentPath = path + '/' + add.body.id;

    const list = await other.get(path);
    const added = await other.post(path).send({ text: 'Someone else’s note' });
    const edit = await other.patch(commentPath).send({ text: 'Rent is paid' });
    const deleted = await other.delete(commentPath);
    const ownerList = await owner.get(path);

    expect([list.status, added.status, edit.status, deleted.status]).toEqual([404, 404, 404, 404]);
    expect(ownerList.body).toEqual([add.body]);
  });

  it('removes a task’s comments when the task is deleted', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    const comments = await database.runAsUser({
      userId,
      run: async transaction => {
        const tasks = new TaskRepository({
          databaseTransaction: transaction,
          stepGroupRepository: new StepGroupRepository({ databaseTransaction: transaction }),
        });
        const taskComments = new TaskCommentRepository({ databaseTransaction: transaction });
        const task = await tasks.createTask({
          userId,
          title: 'Pay rent',
          status: 'ready',
          priority: 'none',
          steps: [
            {
              title: 'Pay rent',
              estimateSeconds: 300,
              loopCount: 1,
              status: 'ready',
              timeSpentSeconds: null,
              groupId: null,
            },
          ],
          groups: [],
        });
        await taskComments.addComment({ userId, taskId: task.id, text: 'Rent is due Friday' });
        await tasks.deleteTask({ id: task.id }, userId);
        return taskComments.findComments({ taskId: task.id }, userId);
      },
    });

    expect(comments).toEqual([]);
  });

  it('rejects a comment insert for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: async transaction => {
          const task = await new TaskRepository({
            databaseTransaction: transaction,
            stepGroupRepository: new StepGroupRepository({ databaseTransaction: transaction }),
          }).createTask({
            userId,
            title: 'Pay rent',
            status: 'ready',
            priority: 'none',
            steps: [
              {
                title: 'Pay rent',
                estimateSeconds: 300,
                loopCount: 1,
                status: 'ready',
                timeSpentSeconds: null,
                groupId: null,
              },
            ],
            groups: [],
          });
          return new TaskCommentRepository({ databaseTransaction: transaction }).addComment({
            userId: otherUserId,
            taskId: task.id,
            text: 'Rent is due Friday',
          });
        },
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('rejects an empty stored comment', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: async transaction => {
          const task = await new TaskRepository({
            databaseTransaction: transaction,
            stepGroupRepository: new StepGroupRepository({ databaseTransaction: transaction }),
          }).createTask({
            userId,
            title: 'Pay rent',
            status: 'ready',
            priority: 'none',
            steps: [
              {
                title: 'Pay rent',
                estimateSeconds: 300,
                loopCount: 1,
                status: 'ready',
                timeSpentSeconds: null,
                groupId: null,
              },
            ],
            groups: [],
          });
          return new TaskCommentRepository({ databaseTransaction: transaction }).addComment({
            userId,
            taskId: task.id,
            text: '',
          });
        },
      })
    ).rejects.toMatchObject({
      cause: { code: '23514', constraint: 'task_comment_text_is_nonblank' },
    });
  });

  it('grants select, insert, update, and delete on task comments to the app role', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'task_comment')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });
});
