import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { startCopy } from './routine-tools.mts';
import { changesStartUp } from './startup-changes.mts';

const COPIES_FOLDER = '/tmp/test-copy/copies';

interface Copy {
  pid: number;
  worktree: string;
  port: number;
  commit?: string;
  skippedAt?: string;
  conflictAt?: string;
}

function run(worktree: string, command: string, commandArguments: string[]): string {
  return execFileSync(command, commandArguments, { cwd: worktree, encoding: 'utf8' }).trim();
}

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function waitForExit(pid: number): Promise<boolean> {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (!isRunning(pid)) return true;
    await sleep(500);
  }
  return false;
}

function readCopies(): Copy[] {
  if (!existsSync(COPIES_FOLDER)) return [];
  return readdirSync(COPIES_FOLDER)
    .filter(name => name.endsWith('.json'))
    .map(name => JSON.parse(readFileSync(`${COPIES_FOLDER}/${name}`, 'utf8')) as Copy)
    .filter(copy => isRunning(copy.pid));
}

function saveCopy(copy: Copy): void {
  writeFileSync(`${COPIES_FOLDER}/${copy.port}.json`, JSON.stringify(copy));
}

function mergeMain(copy: Copy): boolean {
  try {
    run(copy.worktree, 'git', ['merge', '--no-edit', 'origin/main']);
    return true;
  } catch {
    run(copy.worktree, 'git', ['merge', '--abort']);
    const main = run(copy.worktree, 'git', ['rev-parse', 'origin/main']);
    if (copy.conflictAt !== main) {
      saveCopy({ ...copy, conflictAt: main });
      console.log(`COPY CONFLICTS ${copy.port} ${copy.worktree}`);
    }
    return false;
  }
}

function skipDirtyCopy(copy: Copy, head: string): void {
  if (copy.skippedAt === head) return;
  saveCopy({ ...copy, skippedAt: head });
  console.log(`COPY SKIPPED ${copy.port}: uncommitted changes in ${copy.worktree}`);
}

function pushMerge(copy: Copy): void {
  try {
    run(copy.worktree, 'npm', ['run', 'typecheck']);
    run(copy.worktree, 'npm', ['run', 'lint:check']);
    run(copy.worktree, 'git', ['push', '--quiet']);
  } catch {
    console.log(`COPY MERGE NEEDS A FIX ${copy.port}: the typecheck or lint failed, so it is not pushed`);
  }
}

function readCopyFile(port: number): Copy | undefined {
  const file = `${COPIES_FOLDER}/${port}.json`;
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, 'utf8')) as Copy;
}

async function relaunchCopy(copy: Copy, after: string): Promise<boolean> {
  const { worktree, port, pid } = copy;
  try {
    process.kill(pid, 'SIGTERM');
    const exited = await waitForExit(pid);
    if (!exited) {
      console.log(`COPY RELAUNCH FAILED ${port}: the copy process ${pid} did not stop within a minute`);
      return false;
    }
    const started = await startCopy({ worktree, port, logFile: `/tmp/copy-${port}.log` });
    if (!started) {
      console.log(`COPY RELAUNCH FAILED ${port}: the copy did not answer its health check`);
      return false;
    }
    const restarted = readCopyFile(port);
    saveCopy({ ...(restarted ?? copy), worktree, port, commit: after });
    console.log(`COPY RELAUNCHED ${port}, fresh database`);
    return true;
  } catch (error) {
    console.log(`COPY RELAUNCH FAILED ${port}: ${String(error).split('\n')[0]}`);
    return false;
  }
}

async function updateCopy(copy: Copy): Promise<void> {
  const { worktree, port } = copy;
  const before = run(worktree, 'git', ['rev-parse', 'HEAD']);
  if (run(worktree, 'git', ['status', '--porcelain'])) {
    skipDirtyCopy(copy, before);
    return;
  }
  run(worktree, 'git', ['fetch', '--quiet', 'origin']);
  if (!mergeMain(copy)) return;
  const after = run(worktree, 'git', ['rev-parse', 'HEAD']);
  if (after === copy.commit) return;
  const diffArguments = ['diff', '--name-only', copy.commit ?? before, after];
  const changed = run(worktree, 'git', diffArguments).split('\n').filter(Boolean);
  if (!copy.commit || changed.includes('package-lock.json')) {
    run(worktree, 'npm', ['install']);
  }
  run(worktree, 'npm', ['run', 'build:web']);
  if (changesStartUp(changed)) {
    const relaunched = await relaunchCopy(copy, after);
    if (relaunched && before !== after) pushMerge(copy);
    return;
  }
  process.kill(copy.pid, 'SIGUSR2');
  saveCopy({ pid: copy.pid, worktree, port, commit: after });
  console.log(`COPY RESTARTED ${port} on ${after.slice(0, 8)}, ${worktree}`);
  if (before !== after) pushMerge(copy);
}

for (const copy of readCopies()) {
  try {
    await updateCopy(copy);
  } catch (error) {
    console.log(`COPY UPDATE FAILED ${copy.port}: ${String(error).split('\n')[0]}`);
  }
}
console.log('COPIES CHECKED');
