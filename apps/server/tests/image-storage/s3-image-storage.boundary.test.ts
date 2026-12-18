import { randomUUID } from 'node:crypto';

import { describe, expect, inject, it } from 'vitest';

import { openTestImageStorage } from '../_fixtures/image-storage/test-image-storage';

describe('S3 image storage with Garage', () => {
  it('stores an image, reads its bytes, lists its key, and deletes it', async () => {
    const imageStorage = openTestImageStorage(
      inject('databaseSettings'),
      inject('imageStorageSettings')
    );
    const key = `${randomUUID()}/${randomUUID()}`;
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01]);

    await imageStorage.putImage({ key, bytes, contentType: 'image/png' });
    const readBytes = await imageStorage.readImage(key);
    const keysAfterPut = (await imageStorage.listImageKeys()).map(stored => stored.key);
    await imageStorage.deleteImages([key]);
    const keysAfterDelete = (await imageStorage.listImageKeys()).map(stored => stored.key);
    imageStorage.close();

    expect(readBytes).toEqual(bytes);
    expect(keysAfterPut).toContain(key);
    expect(keysAfterDelete).not.toContain(key);
  });

  it('refuses to read a key that is not stored', async () => {
    const imageStorage = openTestImageStorage(
      inject('databaseSettings'),
      inject('imageStorageSettings')
    );

    const read = imageStorage.readImage(`${randomUUID()}/${randomUUID()}`);

    await expect(read).rejects.toThrow();
    imageStorage.close();
  });
});
