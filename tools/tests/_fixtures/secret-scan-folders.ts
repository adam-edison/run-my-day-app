import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { onTestFinished } from 'vitest';

const GIT_TIMEOUT_MILLISECONDS = 4000;

export async function createEmptyFolder(): Promise<string> {
  const systemFolder = tmpdir();
  const folderPrefix = join(systemFolder, 'run-my-day-secrets-');
  const folder = await mkdtemp(folderPrefix);

  onTestFinished(() => rm(folder, { recursive: true }));
  return folder;
}

export async function createFolderWithFile(text: string): Promise<string> {
  const folder = await createEmptyFolder();
  const filePath = join(folder, 'settings.ts');

  await writeFile(filePath, text);
  return folder;
}

export async function createRepositoryWithDeletedText(deletedText: string): Promise<string> {
  const folder = await createFolderWithFile(deletedText);
  const filePath = join(folder, 'settings.ts');
  runGit(folder, ['init', '--quiet']);
  commitAllFiles(folder);
  await writeFile(filePath, "export const title = 'Evening';\n");
  commitAllFiles(folder);
  return folder;
}

export function createFakeGitHubToken(): string {
  const tokenBytes = randomBytes(18);
  const tokenText = tokenBytes.toString('hex');
  return `ghp_${tokenText}`;
}

export function runGit(folder: string, commandArgs: string[]): string {
  return execFileSync('git', commandArgs, {
    cwd: folder,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    timeout: GIT_TIMEOUT_MILLISECONDS,
    killSignal: 'SIGKILL',
  });
}

export function commitAllFiles(folder: string): void {
  const authorArgs = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com'];
  const signingArgs = ['-c', 'commit.gpgSign=false'];
  const commitArgs = ['commit', '--quiet', '--message', 'Change the settings'];
  runGit(folder, ['add', '--all']);
  runGit(folder, [...authorArgs, ...signingArgs, ...commitArgs]);
}
