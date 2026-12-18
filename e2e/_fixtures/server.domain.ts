import type { Page } from '@playwright/test';

import type { TestPostgres } from '../../apps/server/tests/_fixtures/database/database.domain';
import type { TestImageStorage } from '../../apps/server/tests/_fixtures/image-storage/image-storage.domain';

export interface ServerFixtures {
  testPostgres: TestPostgres;
  testImageStorage: TestImageStorage;
}

export interface WebBuildFixtures {
  isWebBuildCopied: boolean;
  webDirectory: string;
}

export interface ServerOptions {
  serverEnv: Record<string, string>;
  serverScript: string;
}

export interface OtherDeviceFixtures {
  openOtherDevice: () => Promise<Page>;
}
