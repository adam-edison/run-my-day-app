import type { TestProject } from 'vitest/node';

import { startTestImageStorage } from './test-image-storage';

export default async function startSharedImageStorage(
  project: TestProject
): Promise<() => Promise<void>> {
  const testImageStorage = await startTestImageStorage();
  project.provide('imageStorageSettings', testImageStorage.settings);
  return testImageStorage.stop;
}
