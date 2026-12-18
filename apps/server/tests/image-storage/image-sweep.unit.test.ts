import { describe, expect, it } from 'vitest';

import { ImageSweepService } from '../../src/image-storage/image-sweep.service';
import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { ImageStorageClientFake } from '../_fakes/image-storage/image-storage-client.fake';

const jpeg = { bytes: new Uint8Array([0xff, 0xd8, 0xff]), contentType: 'image/jpeg' as const };

describe('deleting unused images', () => {
  it('deletes an image whose task was deleted, and keeps an image a task still has', async () => {
    const imageStorageClient = new ImageStorageClientFake(new Date('2026-12-10T08:00:00Z'));
    await imageStorageClient.putImage({ key: 'user-1/kept', ...jpeg });
    await imageStorageClient.putImage({ key: 'user-1/deleted-task', ...jpeg });
    const sweep = new ImageSweepService({
      imageStorageClient,
      storedImageKeyRepository: { listStorageKeys: async () => ['user-1/kept'] },
      clockClient: new ClockClientFake(new Date('2026-12-10T10:00:00Z')),
    });

    const deletedCount = await sweep.deleteUnusedImages();

    expect(deletedCount).toBe(1);
    expect([...imageStorageClient.images.keys()]).toEqual(['user-1/kept']);
  });

  it('keeps an image stored in the last hour, whose upload may still be saving', async () => {
    const imageStorageClient = new ImageStorageClientFake(new Date('2026-12-10T09:30:00Z'));
    await imageStorageClient.putImage({ key: 'user-1/uploading', ...jpeg });
    const sweep = new ImageSweepService({
      imageStorageClient,
      storedImageKeyRepository: { listStorageKeys: async () => [] },
      clockClient: new ClockClientFake(new Date('2026-12-10T10:00:00Z')),
    });

    const deletedCount = await sweep.deleteUnusedImages();

    expect(deletedCount).toBe(0);
    expect([...imageStorageClient.images.keys()]).toEqual(['user-1/uploading']);
  });
});
