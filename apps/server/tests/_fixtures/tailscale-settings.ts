import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { repositoryRoot } from './settings-types';
import { createFolderWithFiles } from './temp-folder';

const schemaName = '.env.schema';
const invalidSettingsPattern = /Invalid env vars: ([A-Z_]+(?:, [A-Z_]+)*)/;

export function readTailscaleSettings(settings: Record<string, string>): unknown {
  const result = loadTailscaleSettings(settings);

  if (result.status !== 0) {
    throw new Error(result.output);
  }

  return JSON.parse(result.stdout);
}

export function listInvalidTailscaleSettings(settings: Record<string, string>): string[] {
  const { output } = loadTailscaleSettings(settings);
  const invalidSettings = invalidSettingsPattern.exec(output)?.[1] ?? '';
  return invalidSettings.split(', ').filter(key => key !== '');
}

function loadTailscaleSettings(settings: Record<string, string>) {
  const schema = readFileSync(join(repositoryRoot, schemaName), 'utf8');
  const schemaFolder = createFolderWithFiles({ [schemaName]: schema });
  const loadArguments = ['varlock', 'load', '--path', schemaFolder];
  const outputArguments = ['--filter', 'TAILSCALE_*', '--format', 'json'];
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, NO_COLOR: '1', ...settings };

  const result = spawnSync('npx', [...loadArguments, ...outputArguments], {
    cwd: repositoryRoot,
    env,
    encoding: 'utf8',
  });

  return {
    status: result.status,
    stdout: result.stdout,
    output: `${result.stdout}${result.stderr}`,
  };
}
