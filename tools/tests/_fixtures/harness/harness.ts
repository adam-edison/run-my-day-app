import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';
import type { StreamNumbers } from '../../../harness/stream-place.domain';
import { createEmptyFolder } from '../secret-scan-folders';
import { createFakeProgram } from '../secret-values/secret-value-check';
import { Refusal } from '../github/answers';
import { connectToFake, PROJECT_ITEMS_PATH, TEST_SETTINGS } from '../github/connected-github';
import { startFakeGitHub, type FakeGitHub } from '../github/fake-github';
import { createContainerPrograms } from './containers';
import { createOriginalCopy } from './original-copy';
import { noteGitHubRequest, PROGRAM_CALLS_FILE } from './program-calls';
import { makeBuildOrder } from './project-items';

const PROGRAM_TIMEOUT_MILLISECONDS = 4000;
const FAKE_CLAUDE_PATH = resolve(import.meta.dirname, 'run-fake-claude.script.ts');
const BAD_GATEWAY = new Refusal(502, 'Bad Gateway');
const fakes = new Map<string, FakeGitHub>();
const INSTALL_PACKAGES = 'mkdir -p node_modules && touch node_modules/.package-lock.json';

export interface ListedFakeSession {
  id: string;
  sessionId: string;
  pid?: number;
  state: string;
  status?: string;
  startedAt: number;
  name: string;
  cwd: string;
  model?: string;
  effort?: string;
}

export async function createDatabasePath(): Promise<string> {
  const folder = await createEmptyFolder();
  return join(folder, '.harness', 'progress.sqlite');
}

export async function createHarness(
  buildOrder: unknown,
  streams: StreamNumbers = { macMini: 0, macBookPro: 4 }
): Promise<Harness> {
  const folder = await createEmptyFolder();
  const repositoryFolder = join(folder, 'original');
  await createOriginalCopy(repositoryFolder);
  const stateFolder = join(folder, 'claude');
  const stateFolders = ['sessions', 'records', 'projects', 'untrusted', 'failing'];
  await Promise.all(stateFolders.map(name => mkdir(join(stateFolder, name), { recursive: true })));

  const callsPath = join(stateFolder, PROGRAM_CALLS_FILE);
  const claudeScript = [
    `printf 'claude %s\\n' "$*" >> '${callsPath}'`,
    `exec '${process.execPath}' '${FAKE_CLAUDE_PATH}' '${stateFolder}' "$@"`,
  ].join('\n');
  const fake = await startFakeGitHub(request => noteGitHubRequest(callsPath, request));
  fake.answers = { [PROJECT_ITEMS_PATH]: buildOrder };
  fakes.set(fake.url, fake);
  const programs = {
    claude: await createFakeProgram('claude', claudeScript),
    npm: await createFakeProgram('npm', INSTALL_PACKAGES),
    ps: await createFakeProgram('ps', 'true'),
  };
  return {
    settings: {
      ...TEST_SETTINGS,
      streams,
      sessions: { model: 'opus', effort: 'high' },
      macMini: { sshAlias: 'mac-mini' },
    },
    repositoryFolder,
    databasePath: join(repositoryFolder, '.harness', 'progress.sqlite'),
    cloneFolderPrefix: join(folder, 'stream-'),
    sessionRecordsFolder: join(stateFolder, 'records'),
    transcriptsFolder: join(stateFolder, 'projects'),
    personalSkillsFolder: join(folder, 'skills'),
    check: {
      path: 'true',
      scriptPath: join(repositoryFolder, 'check.mjs'),
      logPath: join(repositoryFolder, '.harness', 'check.log'),
    },
    page: {
      path: 'true',
      scriptPath: join(repositoryFolder, 'page.mjs'),
      logPath: join(repositoryFolder, '.harness', 'page.log'),
      port: 0,
      httpsPort: 4142,
    },
    containers: await createContainerPrograms(stateFolder),
    github: connectToFake(fake),
    caffeinate: { path: 'caffeinate', timeoutMilliseconds: 0 },
    claude: toProgram(programs.claude),
    git: toProgram('git'),
    npm: toProgram(programs.npm),
    ps: toProgram(programs.ps),
    quickShell: toProgram('bash'),
    shell: toProgram('bash'),
  };
}

export async function runWithCheckListed(harness: Harness): Promise<Harness> {
  return listProgram(harness, harness.check.scriptPath);
}

export async function runWithPageListed(harness: Harness): Promise<Harness> {
  return listProgram(harness, harness.page.scriptPath);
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

export function findFakeGitHub({ github }: Harness): FakeGitHub {
  const fake = fakes.get(github.access.apiUrl);

  if (fake === undefined) {
    throw new Error('This harness has no fake GitHub');
  }

  return fake;
}

export function answerGitHub(harness: Harness, answers: Record<string, unknown>): void {
  const fake = findFakeGitHub(harness);
  fake.answers = { ...fake.answers, ...answers };
}

export function failGitHub(harness: Harness, ...keys: string[]): void {
  answerGitHub(harness, Object.fromEntries(keys.map(key => [key, BAD_GATEWAY])));
}

export function changeBuildOrder(harness: Harness, titles: Record<number, string>): void {
  answerGitHub(harness, { [PROJECT_ITEMS_PATH]: makeBuildOrder(titles) });
}

async function listProgram(harness: Harness, scriptPath: string): Promise<Harness> {
  const psPath = await createFakeProgram('ps', `echo '4199999 1 4199999 node ${scriptPath}'`);
  return { ...harness, ps: toProgram(psPath) };
}

function toStateFolder(harness: Harness): string {
  return dirname(harness.sessionRecordsFolder);
}

function toProgram(path: string): { path: string; timeoutMilliseconds: number } {
  return { path, timeoutMilliseconds: PROGRAM_TIMEOUT_MILLISECONDS };
}
