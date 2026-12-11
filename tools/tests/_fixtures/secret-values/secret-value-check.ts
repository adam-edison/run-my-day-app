import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { delimiter, dirname, join, resolve } from 'node:path';

import { findCommitProblems } from '../../../secret-values/secret-value-check';
import type { SecretValueCheck } from '../../../secret-values/secret-value-check.domain';
import { createEmptyFolder, runGit } from '../secret-scan-folders';
import type {
  FakeBehavior,
  FileTexts,
  HookRewrite,
  SettingsPerConfig,
} from './secret-value-check.domain';

const ENTRY_PATH = resolve(
  import.meta.dirname,
  '../../../secret-values/run-secret-value-check.script.ts'
);
const TSX_PATH = resolve(import.meta.dirname, '../../../../node_modules/.bin/tsx');
const HOOK_PATH = resolve(import.meta.dirname, '../../../../.husky/pre-commit');
const VARLOCK_PATH = resolve(import.meta.dirname, '../../../../node_modules/.bin/varlock');
const NORMAL_TIMEOUT_MILLISECONDS = 4000;
const OWNER_EXECUTABLE_MODE = 0o755;
const PRINT_CONFIG_FILE = 'cat "$(dirname "$0")/$7-$9.json"';
const EMPTY_SETTINGS = { dev: {}, stg: {}, prd: {} };

export const HANGING_BEHAVIOR = {
  script: "trap '' TERM\nexec sleep 30",
  timeoutMilliseconds: 200,
};

export function buildAnsweringBehavior(script: string): FakeBehavior {
  return { script, timeoutMilliseconds: NORMAL_TIMEOUT_MILLISECONDS };
}

export async function writeRepositoryFile(
  folder: string,
  [path, text]: [string, string]
): Promise<void> {
  const filePath = join(folder, path);
  const parentFolder = dirname(filePath);
  await mkdir(parentFolder, { recursive: true });
  await writeFile(filePath, text);
}

export async function createStagedRepository(files: FileTexts): Promise<string> {
  const folder = await createEmptyFolder();
  runGit(folder, ['init', '--quiet']);
  const entries = Object.entries(files);
  const writes = entries.map(entry => writeRepositoryFile(folder, entry));

  await Promise.all(writes);
  stageAllFiles(folder);
  return folder;
}

export function stageAllFiles(folder: string): void {
  runGit(folder, ['add', '--all', '--force']);
}

export async function findRepositoryProblems(
  folder: string,
  settings: SettingsPerConfig
): Promise<string[]> {
  const dopplerPath = await createFakeDoppler(settings);
  const check = buildCheck(folder, dopplerPath);
  return findCommitProblems(check);
}

export async function findStagedProblems(
  files: FileTexts,
  settings: SettingsPerConfig
): Promise<string[]> {
  const folder = await createStagedRepository(files);
  return findRepositoryProblems(folder, settings);
}

export async function findDopplerProblems(behavior: FakeBehavior): Promise<string[]> {
  const folder = await createStagedRepository({ 'notes.txt': 'Morning\n' });
  const { script, timeoutMilliseconds } = behavior;
  const dopplerPath = await createFakeProgram('doppler', script);
  const check = buildCheck(folder, dopplerPath);
  const doppler = { path: dopplerPath, timeoutMilliseconds };
  return findCommitProblems({ ...check, doppler });
}

export async function findGitProblems(behavior: FakeBehavior): Promise<string[]> {
  const folder = await createStagedRepository({ 'notes.txt': 'Morning\n' });
  const dopplerPath = await createFakeDoppler({});
  const check = buildCheck(folder, dopplerPath);
  const { script, timeoutMilliseconds } = behavior;
  const gitPath = await createFakeProgram('git', script);
  const git = { path: gitPath, timeoutMilliseconds };
  return findCommitProblems({ ...check, git });
}

export async function runCheckEntry(
  folder: string,
  settings: SettingsPerConfig
): Promise<{ status: number | null; output: string }> {
  const dopplerPath = await createFakeDoppler(settings);
  const dopplerFolder = dirname(dopplerPath);
  const searchPath = `${dopplerFolder}${delimiter}${process.env.PATH}`;
  const environment = { ...process.env, PATH: searchPath };
  const timeLimit = { timeout: NORMAL_TIMEOUT_MILLISECONDS, killSignal: 'SIGKILL' as const };
  const options = { cwd: folder, env: environment, encoding: 'utf8' as const, ...timeLimit };
  const { status, stdout, stderr } = spawnSync(TSX_PATH, [ENTRY_PATH], options);
  return { status, output: `${stdout}${stderr}` };
}

export async function runHookWithRewrite(
  folder: string,
  { rewrittenText, settings }: HookRewrite
): Promise<{ status: number | null; output: string }> {
  const dopplerPath = await createFakeDoppler(settings);
  const npmScript = [
    'case "$2" in',
    `staged:check) printf '%s\\n' '${rewrittenText}' > a.txt; git add a.txt ;;`,
    `secret-values:check:staged) exec '${TSX_PATH}' '${ENTRY_PATH}' ;;`,
    'esac',
  ].join('\n');
  const npmPath = await createFakeProgram('npm', npmScript);
  const programFolders = [dirname(npmPath), dirname(dopplerPath), process.env.PATH];
  const environment = { ...process.env, PATH: programFolders.join(delimiter) };
  const timeLimit = { timeout: NORMAL_TIMEOUT_MILLISECONDS, killSignal: 'SIGKILL' as const };
  const options = { cwd: folder, env: environment, encoding: 'utf8' as const, ...timeLimit };
  const { status, stdout, stderr } = spawnSync('sh', ['-e', HOOK_PATH], options);
  return { status, output: `${stdout}${stderr}` };
}

export function runPrintedCommand(folder: string, problem: string): string {
  const [, command = ''] = problem.split('Run: ');
  const options = { cwd: folder, timeout: NORMAL_TIMEOUT_MILLISECONDS };
  execFileSync('sh', ['-c', command], { ...options, stdio: 'ignore' });
  const listArgs = ['diff', '--cached', '--name-only'];
  return execFileSync('git', listArgs, { ...options, encoding: 'utf8' });
}

export async function createFakeProgram(name: string, script: string): Promise<string> {
  const folder = await createEmptyFolder();
  const programPath = join(folder, name);

  await writeFile(programPath, `#!/bin/sh\n${script}\n`, { mode: OWNER_EXECUTABLE_MODE });
  return programPath;
}

export async function createFakeDoppler(settings: SettingsPerConfig): Promise<string> {
  const programPath = await createFakeProgram('doppler', PRINT_CONFIG_FILE);
  const programFolder = dirname(programPath);
  const entries = Object.entries({ ...EMPTY_SETTINGS, ...settings });
  const writes = entries.map(([config, configSettings]) => {
    const filePath = join(programFolder, `run-my-day-${config}.json`);
    const text = JSON.stringify(configSettings);
    return writeFile(filePath, text);
  });

  await Promise.all(writes);
  return programPath;
}

export function buildCheck(repositoryFolder: string, dopplerPath: string): SecretValueCheck {
  return {
    repositoryFolder,
    git: { path: 'git', timeoutMilliseconds: NORMAL_TIMEOUT_MILLISECONDS },
    doppler: { path: dopplerPath, timeoutMilliseconds: NORMAL_TIMEOUT_MILLISECONDS },
    varlock: { path: VARLOCK_PATH, timeoutMilliseconds: NORMAL_TIMEOUT_MILLISECONDS },
  };
}
