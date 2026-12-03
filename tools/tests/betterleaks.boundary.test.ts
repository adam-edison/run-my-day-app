import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { beforeAll, describe, expect, it, onTestFinished } from 'vitest';

import { installBetterleaks, runBetterleaks } from '../betterleaks';

const INSTALL_TIMEOUT_MILLISECONDS = 120_000;
const CONFIG_PATH = resolve(import.meta.dirname, '../../.betterleaks.toml');
const SCAN_OPTIONS = ['--redact', '--config', CONFIG_PATH];

beforeAll(installBetterleaks, INSTALL_TIMEOUT_MILLISECONDS);

async function createFolderWithFile(text: string): Promise<string> {
  const systemFolder = tmpdir();
  const folderPrefix = join(systemFolder, 'run-my-day-secrets-');
  const folder = await mkdtemp(folderPrefix);
  onTestFinished(() => rm(folder, { recursive: true }));
  const filePath = join(folder, 'settings.ts');
  await writeFile(filePath, text);
  return folder;
}

function runGit(folder: string, commandArgs: string[]): void {
  execFileSync('git', commandArgs, { cwd: folder, stdio: ['ignore', 'ignore', 'inherit'] });
}

function commitAllFiles(folder: string): void {
  const authorArgs = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com'];
  const signingArgs = ['-c', 'commit.gpgSign=false'];
  const commitArgs = ['commit', '--quiet', '--message', 'Change the settings'];
  runGit(folder, ['add', '--all']);
  runGit(folder, [...authorArgs, ...signingArgs, ...commitArgs]);
}

async function createRepositoryWithDeletedText(deletedText: string): Promise<string> {
  const folder = await createFolderWithFile(deletedText);
  const filePath = join(folder, 'settings.ts');
  runGit(folder, ['init', '--quiet']);
  commitAllFiles(folder);
  await writeFile(filePath, "export const title = 'Evening';\n");
  commitAllFiles(folder);
  return folder;
}

function createFakeGitHubToken(): string {
  const tokenBytes = randomBytes(18);
  const tokenText = tokenBytes.toString('hex');
  return `ghp_${tokenText}`;
}

describe('when a file contains a GitHub token', () => {
  it('reports a leak', async () => {
    const token = createFakeGitHubToken();
    const folder = await createFolderWithFile(`export const token = '${token}';\n`);
    const { status } = runBetterleaks(['dir', folder, ...SCAN_OPTIONS]);
    expect(status).toBe(1);
  });
});

describe('when a file contains an unknown password', () => {
  it('reports a leak', async () => {
    const passwordBytes = randomBytes(18);
    const password = passwordBytes.toString('hex');
    const folder = await createFolderWithFile(
      `export const login = { password: '${password}' };\n`
    );
    const { status } = runBetterleaks(['dir', folder, ...SCAN_OPTIONS]);
    expect(status).toBe(1);
  });
});

describe('when a file contains a known test password', () => {
  it('reports no leak', async () => {
    const folder = await createFolderWithFile(
      "export const login = { password: 'app-password' };\n"
    );
    const { status } = runBetterleaks(['dir', folder, ...SCAN_OPTIONS]);
    expect(status).toBe(0);
  });
});

describe('when a later commit deletes a password', () => {
  it('reports a leak in the Git history', async () => {
    const passwordBytes = randomBytes(18);
    const password = passwordBytes.toString('hex');
    const folder = await createRepositoryWithDeletedText(
      `export const login = { password: '${password}' };\n`
    );
    const { status } = runBetterleaks(['git', folder, ...SCAN_OPTIONS]);
    expect(status).toBe(1);
  });
});

describe('when the Git history contains no secret', () => {
  it('reports no leak', async () => {
    const folder = await createRepositoryWithDeletedText("export const title = 'Morning';\n");
    const { status } = runBetterleaks(['git', folder, ...SCAN_OPTIONS]);
    expect(status).toBe(0);
  });
});

describe('when a file contains no secret', () => {
  it('reports no leak', async () => {
    const folder = await createFolderWithFile("export const title = 'Morning';\n");
    const { status } = runBetterleaks(['dir', folder, ...SCAN_OPTIONS]);
    expect(status).toBe(0);
  });
});
