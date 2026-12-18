import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

import type {
  Command,
  CommandResult,
  ScriptInput,
  SelfHostedInstall,
} from './self-hosted-install.domain';

const COMMAND_TIMEOUT_MILLISECONDS = 300_000;

export function runCommand({ command, commandArgs, cwd, env, input }: Command): CommandResult {
  const timeout = COMMAND_TIMEOUT_MILLISECONDS;
  const options = { cwd, env, input, timeout, encoding: 'utf8' as const };
  const { status, stdout, stderr, error } = spawnSync(command, commandArgs, options);
  assert.ifError(error);
  return { exitCode: status, output: `${stdout}${stderr}` };
}

export function runCompose(
  { folder, env }: SelfHostedInstall,
  composeArgs: string[],
  input?: string
): CommandResult {
  const commandArgs = ['compose', ...composeArgs];
  return runCommand({ command: 'docker', commandArgs, cwd: folder, env, input });
}

export function restoreBackup(
  install: SelfHostedInstall,
  backupName: string,
  privateKey: string
): CommandResult {
  const answers = [backupName, privateKey, 'restore'];
  return runScript({ install, scriptName: 'restore.sh', answers });
}

export function startContainers(install: SelfHostedInstall): CommandResult {
  return runCompose(install, ['up', '--detach', '--wait']);
}

export function stopContainers(install: SelfHostedInstall): void {
  const result = runCompose(install, ['down', '--remove-orphans']);
  assert.equal(result.exitCode, 0, result.output);
}

function runScript({ install, scriptName, answers }: ScriptInput): CommandResult {
  const { folder, env } = install;
  const input = `${answers.join('\n')}\n`;
  const scriptPath = join(folder, 'self-hosting', scriptName);
  return runCommand({ command: 'sh', commandArgs: [scriptPath], cwd: folder, env, input });
}
