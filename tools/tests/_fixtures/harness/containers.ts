import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';
import type { Computer } from '../../../harness/stream-place.domain';
import { withProgressStore } from '../../../harness/progress-store';
import { listStreamSessions } from '../../../harness/session-store';
import { STREAM_TAG_VARIABLE } from '../../../harness/stream-session.domain';

const FAKE_DOCKER_PATH = resolve(import.meta.dirname, 'fake-docker.sh');
const RUN_TESTS_PATH = resolve(import.meta.dirname, 'run-stream-tests.script.ts');
const TSX_PATH = resolve(import.meta.dirname, '../../../../node_modules/.bin/tsx');
const EXECUTABLE_MODE = 0o755;
const DEVELOPMENT_SETTINGS = [
  'DATABASE_NAME=run_my_day_dev',
  'DATABASE_OWNER_USER=owner',
  'IMAGE_STORAGE_ACCESS_KEY_ID=key',
  'BETTER_AUTH_SECRET=secret',
  '',
].join('\n');

interface TestRun {
  stream: number;
  folder: string;
  testArgs: string[];
  stopAfterStart?: boolean;
}

export interface TestRunResult {
  exitCode: number;
  output: string;
}

export async function createContainerPrograms(stateFolder: string): Promise<Harness['containers']> {
  const root = join(stateFolder, 'computers');
  const programFolder = join(stateFolder, 'programs');
  await mkdir(join(root, 'macMini'), { recursive: true });
  await mkdir(join(root, 'macBookPro'), { recursive: true });
  await mkdir(programFolder);
  await writeFile(join(root, 'development-settings'), DEVELOPMENT_SETTINGS);
  await writeFile(join(root, 'container-npm'), 'echo "Tests passed"');
  const imageFilePath = join(stateFolder, 'Dockerfile');
  await writeFile(imageFilePath, 'FROM node:24\n');

  const log = `"$(printf '%s ' "$@")" >> '${root}/container-calls.log'`;
  const programs = {
    docker: `exec bash '${FAKE_DOCKER_PATH}' '${root}' "$@"`,
    doppler: `cat '${root}/development-settings'`,
    nproc: 'echo 6',
    flock: [
      `busy='${root}/turns-are-taken'`,
      'if [ "$1" != -n ]; then shift; exec "$@"; fi',
      'if [ -s "$busy" ]; then sed -i "" 1d "$busy"; exit 1; fi',
    ].join('\n'),
    npm: [
      'if [ "$1" = ci ]; then',
      '  mkdir -p node_modules; touch node_modules/.package-lock.json',
      `else exec bash '${root}/container-npm' "$@"; fi`,
    ].join('\n'),
    curl: [
      `echo "curl" ${log}`,
      'case "$*" in',
      `  */api/health*) if [ -f '${root}/app-does-not-answer' ]; then exit 7; fi ;;`,
      `  *) cat '${root}/sign-up-status' 2>/dev/null || printf 200 ;;`,
      'esac',
    ].join('\n'),
    df: `echo 'Filesystem 1024-blocks Used Available'; echo "disk 1 1 $(cat '${root}/free-kilobytes' 2>/dev/null || echo 20971520)"`,
    ssh: [
      `echo "ssh" >> '${root}/container-calls.log'`,
      `if [ -f '${root}/macMini/off' ]; then`,
      "  echo 'ssh: connect to host mac-mini port 22: Operation timed out' >&2; exit 255",
      'fi',
      'for last in "$@"; do :; done',
      'FAKE_COMPUTER=macMini exec sh -c "$last"',
    ].join('\n'),
    tailscale: [
      `echo "tailscale" ${log}`,
      `if [ "$1" = status ]; then echo '{"Self":{"DNSName":"mini.example.ts.net."}}'; fi`,
    ].join('\n'),
  };
  const writes = Object.entries(programs).map(([name, script]) =>
    writeFile(join(programFolder, name), `#!/bin/bash\n${script}\n`, { mode: EXECUTABLE_MODE })
  );
  await Promise.all(writes);
  return {
    sshPath: join(programFolder, 'ssh'),
    tailscalePath: join(programFolder, 'tailscale'),
    programFolder,
    imageFilePath,
  };
}

export async function runTests(
  harness: Harness,
  { stream, folder, testArgs, stopAfterStart = false }: TestRun
): Promise<TestRunResult> {
  const harnessPath = join(toRoot(harness), 'harness.json');
  await writeFile(harnessPath, JSON.stringify(harness));
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);
  const tag = sessions.find(session => session.stream === stream)?.tag;
  const program = spawn(TSX_PATH, [RUN_TESTS_PATH, harnessPath, folder, ...testArgs], {
    env: { ...process.env, [STREAM_TAG_VARIABLE]: tag },
  });
  const output: string[] = [];
  program.stdout.on('data', chunk => output.push(String(chunk)));
  program.stderr.on('data', chunk => output.push(String(chunk)));

  if (stopAfterStart) {
    program.stdout.once('data', () => program.kill('SIGTERM'));
  }

  const [exitCode] = (await once(program, 'close')) as [number];
  return { exitCode, output: output.join('') };
}

export async function changeComputers(
  harness: Harness,
  files: Record<string, string>
): Promise<void> {
  const writes = Object.entries(files).map(([name, text]) =>
    writeFile(join(toRoot(harness), name), text)
  );
  await Promise.all(writes);
}

export async function listContainerCalls(harness: Harness): Promise<string[]> {
  const text = await readFile(join(toRoot(harness), 'container-calls.log'), 'utf8').catch(() => '');
  return text.split('\n').filter(line => line !== '');
}

export async function listParts(
  harness: Harness,
  computer: Computer,
  kind: 'container' | 'volume' | 'network'
): Promise<string[]> {
  const names = await readdir(join(toRoot(harness), computer, kind)).catch(() => []);
  return names.sort();
}

export async function listDatabases(harness: Harness, computer: Computer): Promise<string[]> {
  const volumes = await listParts(harness, computer, 'volume');
  return volumes.filter(name => name.endsWith('-database'));
}

export async function readPart(
  harness: Harness,
  computer: Computer,
  path: string
): Promise<string> {
  return readFile(join(toRoot(harness), computer, path), 'utf8');
}

export async function addContainer(
  harness: Harness,
  computer: Computer,
  { name, labels }: { name: string; labels: Record<string, string> }
): Promise<void> {
  const folder = join(toRoot(harness), computer, 'container', name);
  const lines = Object.entries(labels).map(([label, value]) => `${label}=${value}\n`);
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, 'labels'), lines.join(''));
}

function toRoot(harness: Harness): string {
  return join(dirname(harness.sessionRecordsFolder), 'computers');
}
