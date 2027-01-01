import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { COMMAND_WAIT_SECONDS, openGitHubWith } from '../github/github-access';
import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';
import { readSettingsFile } from './settings-file';
import { HARNESS_FOLDER_VARIABLE } from './stream-session.domain';

const CODE_FOLDER = resolve(import.meta.dirname, '../..');
const SETTINGS_FILE = 'tools/harness/harness.settings.json';
const CLONE_NAME = 'run-my-day-app-stream-';
const CLONE_FOLDER = new RegExp(`/${CLONE_NAME}\\d+$`);
const TAILSCALE_PATH = '/Applications/Tailscale.app/Contents/MacOS/Tailscale';
const PAGE_PORT = 3099;
const PAGE_HTTPS_PORT = 4142;
const NO_TIMEOUT_MILLISECONDS = 0;
const SHORT_TIMEOUT_MILLISECONDS = 30_000;
const CLAUDE_TIMEOUT_MILLISECONDS = 90_000;
const DOWNLOAD_TIMEOUT_MILLISECONDS = 600_000;

export function readHarness(longestWaitSeconds = COMMAND_WAIT_SECONDS): Harness {
  const repositoryFolder = process.env[HARNESS_FOLDER_VARIABLE] ?? CODE_FOLDER;

  if (CLONE_FOLDER.test(repositoryFolder)) {
    const problem = `${repositoryFolder} is the clone of a work stream`;
    throw new HarnessError(`${problem}. Run the harness from the original copy.`);
  }

  const repositoriesFolder = dirname(repositoryFolder);
  const homeFolder = homedir();
  const claudeFolder = join(homeFolder, '.claude');
  const settings = readSettingsFile(join(CODE_FOLDER, SETTINGS_FILE));
  return {
    settings,
    repositoryFolder,
    databasePath: join(repositoryFolder, '.harness/progress.sqlite'),
    cloneFolderPrefix: join(repositoriesFolder, CLONE_NAME),
    sessionRecordsFolder: join(claudeFolder, 'sessions'),
    transcriptsFolder: join(claudeFolder, 'projects'),
    personalSkillsFolder: join(claudeFolder, 'skills'),
    check: {
      path: join(repositoryFolder, 'node_modules/.bin/tsx'),
      scriptPath: join(repositoryFolder, 'tools/harness/run-harness-check.script.ts'),
      logPath: join(repositoryFolder, '.harness/check.log'),
    },
    page: {
      path: join(repositoryFolder, 'node_modules/.bin/tsx'),
      scriptPath: join(repositoryFolder, 'tools/harness/run-harness-page.script.ts'),
      logPath: join(repositoryFolder, '.harness/page.log'),
      port: PAGE_PORT,
      httpsPort: PAGE_HTTPS_PORT,
    },
    containers: {
      sshPath: 'ssh',
      tailscalePath: TAILSCALE_PATH,
      programFolder: '/usr/local/bin',
      imageFilePath: join(CODE_FOLDER, 'docker/harness/Dockerfile'),
    },
    github: openGitHubWith(settings, longestWaitSeconds),
    caffeinate: { path: 'caffeinate', timeoutMilliseconds: NO_TIMEOUT_MILLISECONDS },
    claude: { path: 'claude', timeoutMilliseconds: CLAUDE_TIMEOUT_MILLISECONDS },
    git: { path: 'git', timeoutMilliseconds: DOWNLOAD_TIMEOUT_MILLISECONDS },
    npm: { path: 'npm', timeoutMilliseconds: DOWNLOAD_TIMEOUT_MILLISECONDS },
    ps: { path: 'ps', timeoutMilliseconds: SHORT_TIMEOUT_MILLISECONDS },
    quickShell: { path: 'bash', timeoutMilliseconds: SHORT_TIMEOUT_MILLISECONDS },
    shell: { path: 'bash', timeoutMilliseconds: DOWNLOAD_TIMEOUT_MILLISECONDS },
  };
}
