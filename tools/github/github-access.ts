import { resolve } from 'node:path';

import { connectToGitHub, type GitHub } from './github-client';
import type { GitHubSettings } from './github.domain';
import { readGitHubSettings } from './github-settings';
import { readGhToken } from './github-token';

const SETTINGS_PATH = resolve(import.meta.dirname, '../harness/harness.settings.json');
const API_URL = 'https://api.github.com';
const TIMEOUT_MILLISECONDS = 30_000;
const PAUSE_MILLISECONDS = 5000;
export const COMMAND_WAIT_SECONDS = 120;

export function openGitHub(): GitHub {
  return openGitHubWith(readGitHubSettings(SETTINGS_PATH), COMMAND_WAIT_SECONDS);
}

export function openGitHubWith(settings: GitHubSettings, longestWaitSeconds: number): GitHub {
  return connectToGitHub({
    settings,
    apiUrl: API_URL,
    timeoutMilliseconds: TIMEOUT_MILLISECONDS,
    pauseMilliseconds: PAUSE_MILLISECONDS,
    longestWaitSeconds,
    readToken: () => readGhToken('gh'),
  });
}
