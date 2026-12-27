import assert from 'node:assert/strict';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { runCommand } from './docker-commands';
import type { CommandResult } from './self-hosted-install.domain';

const REPOSITORY_FOLDER = resolve(import.meta.dirname, '../../..');
const COPIED_PATHS = [
  'compose.yaml',
  '.env.example',
  'docker/database',
  'docker/garage',
  'self-hosting',
];
const NEW_KEY_LINE = /^CALENDAR_TOKEN_ENCRYPTION_KEY=([A-Za-z0-9+/]{43}=)$/m;

export function createInstallFolder(): string {
  const systemFolder = tmpdir();
  const folderPrefix = join(systemFolder, 'run-my-day-self-hosting-');
  const folder = mkdtempSync(folderPrefix);
  COPIED_PATHS.forEach(path => {
    const sourcePath = join(REPOSITORY_FOLDER, path);
    const copyPath = join(folder, path);
    cpSync(sourcePath, copyPath, { recursive: true });
  });
  return folder;
}

export function runCreateSettings(folder: string, env = process.env): CommandResult {
  const commandArgs = ['self-hosting/create-settings.sh'];
  return runCommand({ command: 'sh', commandArgs, cwd: folder, env });
}

export function readNewKey(settingsText: string): string {
  const key = NEW_KEY_LINE.exec(settingsText)?.[1];
  assert(key !== undefined, 'The settings file has no new calendar key.');
  return key;
}
