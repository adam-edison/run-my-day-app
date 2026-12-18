import { describe, expect, it } from 'vitest';

import { JPEG_BYTES, openTaskWithImages } from '../_fixtures/task/task-image-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('task image API', () => {
  it('stores an uploaded JPEG and serves it back to its owner', async () => {
    const { client, taskId, imageStorageClient } = await openTaskWithImages(userId);

    const upload = await client
      .post(`/api/tasks/${taskId}/images`)
      .attach('image', JPEG_BYTES, { filename: 'bike-light.jpg', contentType: 'image/jpeg' });
    const read = await client.get(`/api/images/${upload.body.id}`).buffer(true);

    expect(upload.status).toBe(200);
    expect(upload.body).toEqual({ id: expect.any(String) });
    expect([...imageStorageClient.images.keys()]).toEqual([`${userId}/${upload.body.id}`]);
    expect(read.status).toBe(200);
    expect(read.headers['content-type']).toBe('image/jpeg');
    expect(read.headers['x-content-type-options']).toBe('nosniff');
    expect(read.headers['cache-control']).toBe('private, max-age=31536000, immutable');
    expect(Buffer.from(read.body)).toEqual(JPEG_BYTES);
  });

  it('serves an image to an image tag without the CSRF header', async () => {
    const { client, taskId } = await openTaskWithImages(userId);
    const upload = await client
      .post(`/api/tasks/${taskId}/images`)
      .attach('image', JPEG_BYTES, { filename: 'bike-light.jpg', contentType: 'image/jpeg' });

    const read = await client.get(`/api/images/${upload.body.id}`).set('X-CSRF-Token', '');

    expect(read.status).toBe(200);
  });

  it('refuses a GIF named photo.jpg and stores nothing', async () => {
    const { client, taskId, imageStorageClient } = await openTaskWithImages(userId);

    const upload = await client
      .post(`/api/tasks/${taskId}/images`)
      .attach('image', Buffer.from('GIF89a'), { filename: 'photo.jpg', contentType: 'image/jpeg' });

    expect(upload.status).toBe(415);
    expect(upload.body.message).toBe('Choose a JPEG or PNG image.');
    expect(imageStorageClient.images.size).toBe(0);
  });

  it('refuses an image larger than 20 MB', async () => {
    const { client, taskId, imageStorageClient } = await openTaskWithImages(userId);
    const largeImage = Buffer.concat([JPEG_BYTES, Buffer.alloc(20 * 1024 * 1024)]);

    const upload = await client
      .post(`/api/tasks/${taskId}/images`)
      .attach('image', largeImage, { filename: 'large.jpg', contentType: 'image/jpeg' });

    expect(upload.status).toBe(413);
    expect(imageStorageClient.images.size).toBe(0);
  });

  it('refuses an upload to a Done task', async () => {
    const { client, taskId, imageStorageClient } = await openTaskWithImages(userId);
    await client.post('/rpc/tasks/complete').send({ json: { id: taskId } });

    const upload = await client
      .post(`/api/tasks/${taskId}/images`)
      .attach('image', JPEG_BYTES, { filename: 'bike-light.jpg', contentType: 'image/jpeg' });

    expect(upload.status).toBe(423);
    expect(imageStorageClient.images.size).toBe(0);
  });

  it('answers not found for an image ID that is not stored', async () => {
    const { client } = await openTaskWithImages(userId);

    const read = await client.get('/api/images/0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10');

    expect(read.status).toBe(404);
  });

  it('answers not found for an upload to a task that does not exist', async () => {
    const { client } = await openTaskWithImages(userId);

    const upload = await client
      .post('/api/tasks/0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10/images')
      .attach('image', JPEG_BYTES, { filename: 'bike-light.jpg', contentType: 'image/jpeg' });

    expect(upload.status).toBe(404);
  });

  it('keeps serving an image after its line is removed from the notes', async () => {
    const { client, taskId, stepId } = await openTaskWithImages(userId);
    const upload = await client
      .post(`/api/tasks/${taskId}/images`)
      .attach('image', JPEG_BYTES, { filename: 'bike-light.jpg', contentType: 'image/jpeg' });
    const save = await client.patch(`/api/tasks/${taskId}`).send({
      title: 'Fix the bike light',
      notes: 'Old light',
      groups: [],
      steps: [{ id: stepId, title: 'Fix the bike light', estimateSeconds: 300, groupId: null }],
      due: null,
      repeat: null,
    });

    const read = await client.get(`/api/images/${upload.body.id}`);

    expect(save.status).toBe(200);
    expect(read.status).toBe(200);
  });
});
