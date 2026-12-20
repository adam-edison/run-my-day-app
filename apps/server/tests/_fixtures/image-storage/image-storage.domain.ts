import type { ImageStorageSettings } from '../../../src/app-config.domain';

export type ImageStorageTestSettings = ImageStorageSettings;

export interface TestImageStorage {
  settings: ImageStorageTestSettings;
  stop: () => Promise<void>;
}
