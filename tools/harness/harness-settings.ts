import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import type { Harness } from './harness.domain';
import { HARNESS_FOLDER_VARIABLE } from './stream-session.domain';

const CODE_FOLDER = resolve(import.meta.dirname, '../..');
const REPOSITORY_FOLDER = process.env[HARNESS_FOLDER_VARIABLE] ?? CODE_FOLDER;
const REPOSITORIES_FOLDER = dirname(REPOSITORY_FOLDER);
const CLAUDE_FOLDER = join(homedir(), '.claude');
const SHORT_TIMEOUT_MILLISECONDS = 30_000;
const CLAUDE_TIMEOUT_MILLISECONDS = 90_000;
const DOWNLOAD_TIMEOUT_MILLISECONDS = 600_000;

export const HARNESS: Harness = {
  repositoryFolder: REPOSITORY_FOLDER,
  databasePath: join(REPOSITORY_FOLDER, '.harness/progress.sqlite'),
  cloneFolderPrefix: join(REPOSITORIES_FOLDER, 'run-my-day-app-stream-'),
  sessionRecordsFolder: join(CLAUDE_FOLDER, 'sessions'),
  personalSkillsFolder: join(CLAUDE_FOLDER, 'skills'),
  check: {
    path: join(REPOSITORY_FOLDER, 'node_modules/.bin/tsx'),
    scriptPath: join(REPOSITORY_FOLDER, 'tools/harness/run-harness-check.script.ts'),
    logPath: join(REPOSITORY_FOLDER, '.harness/check.log'),
  },
  gh: { path: 'gh', timeoutMilliseconds: SHORT_TIMEOUT_MILLISECONDS },
  claude: { path: 'claude', timeoutMilliseconds: CLAUDE_TIMEOUT_MILLISECONDS },
  git: { path: 'git', timeoutMilliseconds: DOWNLOAD_TIMEOUT_MILLISECONDS },
  npm: { path: 'npm', timeoutMilliseconds: DOWNLOAD_TIMEOUT_MILLISECONDS },
  ps: { path: 'ps', timeoutMilliseconds: SHORT_TIMEOUT_MILLISECONDS },
};
