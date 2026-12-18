import type { ImageType } from '@run-my-day/core/task-image';

import type { ImageStorageConfig } from '../app-config.domain';

export interface StoredImage {
  key: string;
  bytes: Uint8Array;
  contentType: ImageType;
}

export interface StoredImageKey {
  key: string;
  storedAt: Date;
}

export interface ImageStorageClientInterface {
  putImage(image: StoredImage): Promise<void>;
  readImage(key: string): Promise<Uint8Array>;
  listImageKeys(): Promise<StoredImageKey[]>;
  deleteImages(keys: string[]): Promise<void>;
}

export interface StoredImageKeyRepositoryInterface {
  listStorageKeys(): Promise<string[]>;
}

export interface ImageSweepServiceInterface {
  deleteUnusedImages(): Promise<number>;
}

export interface ImageStorageClientInput {
  config: { imageStorage: ImageStorageConfig };
}

export function toImageKey(userId: string, imageId: string): string {
  return `${userId}/${imageId}`;
}
