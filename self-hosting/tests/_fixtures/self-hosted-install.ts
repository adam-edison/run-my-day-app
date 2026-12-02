import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const REPOSITORY_FOLDER = resolve(import.meta.dirname, '../../..');
const IMAGE = 'run-my-day-server';
const COPIED_PATHS = ['compose.yaml', '.env.example', 'docker/database', 'self-hosting'];

export const PORT = '3987';
export const BASE_URL = `http://localhost:${PORT}`;
export const FIRST_VERSION = '0.0.1-test';
export const SECOND_VERSION = '0.0.2-test';

export interface ScriptResult {
  exitCode: number | null;
  output: string;
}

export interface SelfHostedInstall {
  folder: string;
  backupFolder: string;
  env: NodeJS.ProcessEnv;
}

export function createSelfHostedInstall(): SelfHostedInstall {
  const systemFolder = tmpdir();
  const folderPrefix = join(systemFolder, 'run-my-day-self-hosting-');
  const folder = mkdtempSync(folderPrefix);
  COPIED_PATHS.forEach(path => {
    const sourcePath = join(REPOSITORY_FOLDER, path);
    const copyPath = join(folder, path);
    cpSync(sourcePath, copyPath, { recursive: true });
  });
  const backupFolder = join(folder, 'backups');
  mkdirSync(backupFolder);
  const env = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    COMPOSE_PROJECT_NAME: `run-my-day-test-${process.pid}`,
    RUN_MY_DAY_IMAGE: IMAGE,
  };
  return { folder, backupFolder, env };
}

export function buildTestImages(): void {
  [FIRST_VERSION, SECOND_VERSION].forEach(version => {
    const buildScript = join(REPOSITORY_FOLDER, 'self-hosting/build-image.sh');
    const { status, stderr } = spawnSync('sh', [buildScript, version], { encoding: 'utf8' });
    assert.equal(status, 0, stderr);
  });
}

interface ScriptInput {
  install: SelfHostedInstall;
  scriptName: string;
  answers: string[];
}

export function runScript({ install, scriptName, answers }: ScriptInput): ScriptResult {
  const { folder, env } = install;
  const input = `${answers.join('\n')}\n`;
  const scriptPath = join(folder, 'self-hosting', scriptName);
  const options = { cwd: folder, env, input, encoding: 'utf8' as const };
  const { status, stdout, stderr } = spawnSync('sh', [scriptPath], options);
  return { exitCode: status, output: `${stdout}${stderr}` };
}

export function runCompose({ folder, env }: SelfHostedInstall, composeArgs: string[]): string {
  const options = { cwd: folder, env, encoding: 'utf8' as const };
  const { stdout, stderr } = spawnSync('docker', ['compose', ...composeArgs], options);
  return `${stdout}${stderr}`;
}

export function listBackupNames({ backupFolder }: SelfHostedInstall): string[] {
  const fileNames = readdirSync(backupFolder);
  const backupNames = fileNames.filter(fileName => fileName.endsWith('.dump.age'));
  return backupNames.sort();
}

export function removeSelfHostedInstall(install: SelfHostedInstall): void {
  runCompose(install, ['--profile', 'restore', 'down', '--volumes']);
  rmSync(install.folder, { recursive: true, force: true });
}

export function sendSignUp(email: string): Promise<Response> {
  return sendAuthRequest('sign-up/email', { name: 'Ada', email, password: 'a-long-test-password' });
}

export function sendSignIn(email: string): Promise<Response> {
  return sendAuthRequest('sign-in/email', { email, password: 'a-long-test-password' });
}

function sendAuthRequest(path: string, content: Record<string, string>): Promise<Response> {
  const headers = { 'Content-Type': 'application/json', Origin: BASE_URL };
  const body = JSON.stringify(content);
  return fetch(`${BASE_URL}/api/auth/${path}`, { method: 'POST', headers, body });
}
