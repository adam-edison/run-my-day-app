import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';
import { commitAllFiles, createEmptyFolder, runGit } from '../secret-scan-folders';
import { createFakeProgram } from '../secret-values/secret-value-check';

const PROGRAM_TIMEOUT_MILLISECONDS = 4000;
const FAKE_CLAUDE_PATH = resolve(import.meta.dirname, 'run-fake-claude.script.ts');
const FAKE_GITHUB_PATH = resolve(import.meta.dirname, 'run-fake-github.script.ts');
const DEVELOPER_ACCOUNT = 'developer';
const INSTALL_PACKAGES = 'mkdir -p node_modules && touch node_modules/.package-lock.json';

export interface ListedFakeSession {
  id: string;
  sessionId: string;
  pid?: number;
  state: string;
  status?: string;
  startedAt: number;
  name: string;
}

export async function createDatabasePath(): Promise<string> {
  const folder = await createEmptyFolder();
  return join(folder, '.harness', 'progress.sqlite');
}

export async function createHarness(ghScript: string): Promise<Harness> {
  const folder = await createEmptyFolder();
  const repositoryFolder = join(folder, 'original');
  await createOriginalCopy(repositoryFolder);
  const stateFolder = join(folder, 'claude');
  const stateFolders = ['sessions', 'records', 'untrusted', 'failing'];
  await Promise.all(stateFolders.map(name => mkdir(join(stateFolder, name), { recursive: true })));

  const claudeScript = `exec '${process.execPath}' '${FAKE_CLAUDE_PATH}' '${stateFolder}' "$@"`;
  const buildOrderPath = join(stateFolder, 'build-order.json');
  const githubScript = [
    `printf '%s\\n' "$*" >> '${join(stateFolder, 'gh-calls.log')}'`,
    `if [ "$1" = api ]; then exec '${process.execPath}' '${FAKE_GITHUB_PATH}' '${stateFolder}' "$@"; fi`,
    `if [ "$1" = project ] && [ -f '${buildOrderPath}' ]; then cat '${buildOrderPath}'; exit 0; fi`,
    ghScript,
  ].join('\n');
  const programs = {
    gh: await createFakeProgram('gh', githubScript),
    claude: await createFakeProgram('claude', claudeScript),
    npm: await createFakeProgram('npm', INSTALL_PACKAGES),
    ps: await createFakeProgram('ps', 'true'),
  };
  return {
    settings: {
      developerAccount: DEVELOPER_ACCOUNT,
      buildOrderProject: { owner: 'project-owner', number: 4 },
    },
    repositoryFolder,
    databasePath: join(repositoryFolder, '.harness', 'progress.sqlite'),
    cloneFolderPrefix: join(folder, 'stream-'),
    sessionRecordsFolder: join(stateFolder, 'records'),
    personalSkillsFolder: join(folder, 'skills'),
    check: {
      path: 'true',
      scriptPath: join(repositoryFolder, 'check.mjs'),
      logPath: join(repositoryFolder, '.harness', 'check.log'),
    },
    gh: toProgram(programs.gh),
    claude: toProgram(programs.claude),
    git: toProgram('git'),
    npm: toProgram(programs.npm),
    ps: toProgram(programs.ps),
  };
}

export async function runWithCheckListed(harness: Harness): Promise<Harness> {
  const line = `4199999 1 4199999 node ${harness.check.scriptPath}`;
  const psPath = await createFakeProgram('ps', `echo '${line}'`);
  return { ...harness, ps: toProgram(psPath) };
}

export function printJson(output: unknown): string {
  const json = JSON.stringify(output);
  return `printf '%s' '${json}'`;
}

export function printTickets(titles: Record<number, string>): string {
  return printJson({ items: toBuildOrderItems(titles) });
}

export async function listFakeSessions(harness: Harness): Promise<ListedFakeSession[]> {
  const folder = join(toStateFolder(harness), 'sessions');
  const fileNames = await readdir(folder);
  const texts = await Promise.all(fileNames.map(name => readFile(join(folder, name), 'utf8')));
  const sessions = texts.map(text => JSON.parse(text) as ListedFakeSession);
  return sessions.sort((first, second) => first.name.localeCompare(second.name));
}

export async function findFakeSession(harness: Harness, name: string): Promise<ListedFakeSession> {
  const sessions = await listFakeSessions(harness);
  const session = sessions.find(listed => listed.name === name);

  if (session === undefined) {
    throw new Error(`The fake claude has no session named "${name}"`);
  }

  return session;
}

export async function changeFakeSession(
  harness: Harness,
  name: string,
  changes: Partial<ListedFakeSession>
): Promise<void> {
  const session = await findFakeSession(harness, name);
  const text = JSON.stringify({ ...session, ...changes });
  await writeFile(join(toStateFolder(harness), 'sessions', `${session.id}.json`), text);
}

export async function disconnectFromPhone(harness: Harness, name: string): Promise<void> {
  const { pid } = await findFakeSession(harness, name);
  const recordPath = join(harness.sessionRecordsFolder, `${pid}.json`);
  await writeFile(recordPath, JSON.stringify({ pid }));
}

export async function distrustFolder(harness: Harness, folderName: string): Promise<void> {
  await writeFile(join(toStateFolder(harness), 'untrusted', folderName), '');
}

export async function trustFolder(harness: Harness, folderName: string): Promise<void> {
  await rm(join(toStateFolder(harness), 'untrusted', folderName));
}

export async function removeFakeSession(harness: Harness, name: string): Promise<void> {
  const { id } = await findFakeSession(harness, name);
  await rm(join(toStateFolder(harness), 'sessions', `${id}.json`));
}

export async function failForSession(
  harness: Harness,
  command: 'respawn' | 'stop',
  name: string
): Promise<void> {
  const { id } = await findFakeSession(harness, name);
  await writeFile(join(toStateFolder(harness), 'failing', `${command}-${id}`), '');
}

export async function endFailureForSession(
  harness: Harness,
  command: 'respawn' | 'stop',
  name: string
): Promise<void> {
  const { id } = await findFakeSession(harness, name);
  await rm(join(toStateFolder(harness), 'failing', `${command}-${id}`));
}

export async function failLaunchesLate(harness: Harness): Promise<void> {
  await writeFile(join(toStateFolder(harness), 'failing', 'late-launch'), '');
}

export async function endLaunchFailures(harness: Harness): Promise<void> {
  await rm(join(toStateFolder(harness), 'failing', 'late-launch'));
}

export async function listClaudeCalls(harness: Harness, command: string): Promise<string[][]> {
  const text = await readFile(join(toStateFolder(harness), 'calls.jsonl'), 'utf8');
  const calls = text
    .trim()
    .split('\n')
    .map(line => JSON.parse(line) as string[]);
  return calls.filter(([first]) => first === command);
}

export async function answerGitHub(
  harness: Harness,
  answers: Record<string, unknown>
): Promise<void> {
  const statePath = join(toStateFolder(harness), 'github.json');
  const before = await readGitHubState(statePath);
  await writeFile(statePath, JSON.stringify({ ...before, ...answers }));
}

export async function changeBuildOrder(
  harness: Harness,
  titles: Record<number, string>
): Promise<void> {
  const items = toBuildOrderItems(titles);
  await writeFile(join(toStateFolder(harness), 'build-order.json'), JSON.stringify({ items }));
}

export async function writeSettingsFile(text: string): Promise<string> {
  const folder = await createEmptyFolder();
  const path = join(folder, 'harness.settings.json');
  await writeFile(path, text);
  return path;
}

export async function listGhCalls(harness: Harness): Promise<string[]> {
  const callsPath = join(toStateFolder(harness), 'gh-calls.log');
  const text = await readFile(callsPath, 'utf8').catch(() => '');
  return text.split('\n').filter(line => line !== '');
}

async function readGitHubState(statePath: string): Promise<Record<string, unknown>> {
  const text = await readFile(statePath, 'utf8').catch(() => '{}');
  return JSON.parse(text) as Record<string, unknown>;
}

function toBuildOrderItems(titles: Record<number, string>): object[] {
  return Object.entries(titles).map(([number, title]) => ({
    content: { number: Number(number), title, type: 'Issue' },
    status: 'Todo',
    milestone: { title: '3. Alpha 0' },
    labels: [`area: ${number}`],
  }));
}

function toStateFolder(harness: Harness): string {
  return dirname(harness.sessionRecordsFolder);
}

function toProgram(path: string): { path: string; timeoutMilliseconds: number } {
  return { path, timeoutMilliseconds: PROGRAM_TIMEOUT_MILLISECONDS };
}

async function createOriginalCopy(folder: string): Promise<void> {
  await mkdir(join(folder, '.harness'), { recursive: true });
  await writeFile(join(folder, 'README.md'), 'Run My Day\n');
  runGit(folder, ['init', '--quiet']);
  runGit(folder, ['remote', 'add', 'origin', folder]);
  commitAllFiles(folder);
}
