import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
} from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { StoredImageKeyRepository } from '../../src/image-storage/stored-image-key.repository';
import { TaskImageRepository } from '../../src/task-image/task-image.repository';

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);

describe('task images with PostgreSQL and Garage', () => {
  it('stores an uploaded PNG and serves it only to its owner', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const owner = await signUpAgent(app, '203.0.113.220');
    const other = await signUpAgent(app, '203.0.113.221');
    const task = await owner.post('/api/tasks').send({ title: 'Replace the battery' });

    const upload = await owner
      .post(`/api/tasks/${task.body.id}/images`)
      .attach('image', PNG_BYTES, { filename: 'new-battery.png', contentType: 'image/png' });
    const ownerRead = await owner.get(`/api/images/${upload.body.id}`).buffer(true);
    const otherRead = await other.get(`/api/images/${upload.body.id}`);

    expect(upload.status).toBe(200);
    expect(ownerRead.status).toBe(200);
    expect(ownerRead.headers['content-type']).toBe('image/png');
    expect(Buffer.from(ownerRead.body)).toEqual(PNG_BYTES);
    expect(otherRead.status).toBe(404);
  });

  it('removes the image record with its task, so the image is no longer served', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.222');
    const task = await client.post('/api/tasks').send({ title: 'Replace the battery' });
    const upload = await client
      .post(`/api/tasks/${task.body.id}/images`)
      .attach('image', PNG_BYTES, { filename: 'new-battery.png', contentType: 'image/png' });

    const deleted = await client.delete(`/api/tasks/${task.body.id}`);
    const read = await client.get(`/api/images/${upload.body.id}`);
    const storedKeys = await new StoredImageKeyRepository({
      databaseClient: createOwnerDatabaseClient(),
    }).listStorageKeys();

    expect(deleted.status).toBe(200);
    expect(read.status).toBe(404);
    expect(storedKeys.some(key => key.endsWith(upload.body.id))).toBe(false);
  });

  it('rejects an image record for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new TaskImageRepository({ databaseTransaction: transaction }).addImage({
            id: '2e5b1c8a-7d3f-4a9e-8b6c-1f0d2e3a4b5c',
            userId: otherUserId,
            taskId: '0b7e7c2e-3f0f-4d55-9a49-6f1f0e7c2d10',
            storageKey: `${otherUserId}/2e5b1c8a-7d3f-4a9e-8b6c-1f0d2e3a4b5c`,
            contentType: 'image/png',
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });
});
