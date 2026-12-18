import type { TestProject } from 'vitest/node';

import type { ImageStorageTestSettings } from './image-storage.domain';
import { startTestImageStorage } from './test-image-storage';

declare module 'vitest' {
  export interface ProvidedContext {
    imageStorageSettings: ImageStorageTestSettings;
  }
}

export default async function startSharedImageStorage(
  project: TestProject
): Promise<() => Promise<void>> {
  const testImageStorage = await startTestImageStorage();
  project.provide('imageStorageSettings', testImageStorage.settings);
  return testImageStorage.stop;
}
