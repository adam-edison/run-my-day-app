import { describe, expect, it } from 'vitest';
import { waitFor } from 'xstate';

import { startUpload } from '../_fixtures/task-image/image-upload';

const taskId = '6f1c2b3a-4d5e-4f60-8a71-b2c3d4e5f607';
const imageId = '0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10';

describe('uploading an image', () => {
  it('inserts the image Markdown after the server stores the image', async () => {
    const image = new File(['jpeg bytes'], 'bike-light.jpg', { type: 'image/jpeg' });
    const { actor, uploadImage, insertImage } = startUpload(taskId, async () => ({
      type: 'uploaded',
      image: { id: imageId },
    }));

    actor.send({ type: 'imageChosen', image });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(uploadImage).toHaveBeenCalledWith({ taskId, image }, expect.any(AbortSignal));
    expect(insertImage).toHaveBeenCalledWith(`![bike-light](/api/images/${imageId})`);
    expect(actor.getSnapshot().context.rejection).toBeNull();
  });

  it('shows the upload as busy until the server answers', () => {
    const image = new File(['jpeg bytes'], 'bike-light.jpg', { type: 'image/jpeg' });
    const { actor } = startUpload(taskId, () => new Promise(() => undefined));

    actor.send({ type: 'imageChosen', image });

    expect(actor.getSnapshot().value).toBe('uploading');
  });

  it('refuses an image larger than 20 MB without sending it', () => {
    const image = new File([new Uint8Array(20 * 1024 * 1024 + 1)], 'large.jpg', {
      type: 'image/jpeg',
    });
    const { actor, uploadImage } = startUpload(taskId, async () => ({
      type: 'uploaded',
      image: { id: imageId },
    }));

    actor.send({ type: 'imageChosen', image });

    expect(uploadImage).not.toHaveBeenCalled();
    expect(actor.getSnapshot().context.rejection).toBe('tooLarge');
  });

  it('refuses a GIF without sending it', () => {
    const image = new File(['gif bytes'], 'animation.gif', { type: 'image/gif' });
    const { actor, uploadImage } = startUpload(taskId, async () => ({
      type: 'uploaded',
      image: { id: imageId },
    }));

    actor.send({ type: 'imageChosen', image });

    expect(uploadImage).not.toHaveBeenCalled();
    expect(actor.getSnapshot().context.rejection).toBe('wrongType');
  });

  it('records the server refusal and inserts nothing', async () => {
    const image = new File(['not a jpeg'], 'photo.jpg', { type: 'image/jpeg' });
    const { actor, insertImage } = startUpload(taskId, async () => ({
      type: 'rejected',
      rejection: 'wrongType',
    }));

    actor.send({ type: 'imageChosen', image });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(insertImage).not.toHaveBeenCalled();
    expect(actor.getSnapshot().context.rejection).toBe('wrongType');
  });

  it('records a failed request as a failed upload', async () => {
    const image = new File(['jpeg bytes'], 'bike-light.jpg', { type: 'image/jpeg' });
    const { actor } = startUpload(taskId, async () => {
      throw new TypeError('Failed to fetch');
    });

    actor.send({ type: 'imageChosen', image });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(actor.getSnapshot().context.rejection).toBe('failed');
  });

  it('clears an earlier refusal when the next image uploads', async () => {
    const gif = new File(['gif bytes'], 'animation.gif', { type: 'image/gif' });
    const jpeg = new File(['jpeg bytes'], 'bike-light.jpg', { type: 'image/jpeg' });
    const { actor } = startUpload(taskId, async () => ({
      type: 'uploaded',
      image: { id: imageId },
    }));

    actor.send({ type: 'imageChosen', image: gif });
    actor.send({ type: 'imageChosen', image: jpeg });
    await waitFor(actor, snapshot => snapshot.matches('ready'));

    expect(actor.getSnapshot().context.rejection).toBeNull();
  });
});
