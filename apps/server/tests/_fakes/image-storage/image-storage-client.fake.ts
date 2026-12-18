import type {
  ImageStorageClientInterface,
  StoredImage,
  StoredImageKey,
} from '../../../src/image-storage/image-storage.domain';

export class ImageStorageClientFake implements ImageStorageClientInterface {
  readonly images = new Map<string, StoredImage & { storedAt: Date }>();
  private readonly storedAt: Date;

  constructor(storedAt = new Date('2026-12-10T10:00:00.000Z')) {
    this.storedAt = storedAt;
  }

  async putImage(image: StoredImage): Promise<void> {
    this.images.set(image.key, { ...image, storedAt: this.storedAt });
  }

  async readImage(key: string): Promise<Uint8Array> {
    const image = this.images.get(key);

    if (image === undefined) {
      throw new Error(`No image is stored at ${key}.`);
    }

    return image.bytes;
  }

  async listImageKeys(): Promise<StoredImageKey[]> {
    return [...this.images.values()].map(({ key, storedAt }) => ({ key, storedAt }));
  }

  async deleteImages(keys: string[]): Promise<void> {
    keys.forEach(key => this.images.delete(key));
  }
}
