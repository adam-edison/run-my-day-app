import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

import { runCommand } from './docker-commands';
import type { Command, CommandResult, ProgramInput } from './self-hosted-install.domain';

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

export function runCreateSettings(
  folder: string,
  { env = process.env, input }: Pick<Command, 'env' | 'input'> = {}
): CommandResult {
  const commandArgs = ['self-hosting/create-settings.sh'];
  return runCommand({ command: 'sh', commandArgs, cwd: folder, env, input });
}

export function addProgram({ folder, name, script }: ProgramInput): NodeJS.ProcessEnv {
  const programFolder = join(folder, 'programs');
  mkdirSync(programFolder, { recursive: true });
  writeFileSync(join(programFolder, name), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  return { PATH: `${programFolder}${delimiter}${process.env.PATH}`, HOME: process.env.HOME };
}

export function readNewKey(settingsText: string): string {
  const key = NEW_KEY_LINE.exec(settingsText)?.[1];
  assert(key !== undefined, 'The settings file has no new calendar key.');
  return key;
}
