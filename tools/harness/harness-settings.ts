import { resolve } from 'node:path';

import type { Harness } from './harness.domain';

const REPOSITORY_FOLDER = resolve(import.meta.dirname, '../..');
const DATABASE_PATH = resolve(REPOSITORY_FOLDER, '.harness/progress.sqlite');
const GH_TIMEOUT_MILLISECONDS = 30_000;

export const HARNESS: Harness = {
  databasePath: DATABASE_PATH,
  gh: { path: 'gh', timeoutMilliseconds: GH_TIMEOUT_MILLISECONDS },
};
