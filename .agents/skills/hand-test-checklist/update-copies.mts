import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const COPIES_FOLDER = '/tmp/test-copy/copies';

interface Copy {
  pid: number;
  worktree: string;
  port: number;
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

function readCopies(): Copy[] {
  if (!existsSync(COPIES_FOLDER)) return [];
  return readdirSync(COPIES_FOLDER)
    .filter(name => name.endsWith('.json'))
    .map(name => JSON.parse(readFileSync(`${COPIES_FOLDER}/${name}`, 'utf8')) as Copy)
    .filter(copy => isRunning(copy.pid));
}

function mergeMain(copy: Copy): boolean {
  try {
    run(copy.worktree, 'git', ['merge', '--no-edit', 'origin/main']);
    return true;
  } catch {
    run(copy.worktree, 'git', ['merge', '--abort']);
    console.log(`COPY CONFLICTS ${copy.port} ${copy.worktree}`);
    return false;
  }
}

function updateCopy(copy: Copy): void {
  const { worktree, port } = copy;
  if (run(worktree, 'git', ['status', '--porcelain'])) {
    console.log(`COPY SKIPPED ${port}: uncommitted changes in ${worktree}`);
    return;
  }
  run(worktree, 'git', ['fetch', '--quiet', 'origin']);
  const before = run(worktree, 'git', ['rev-parse', 'HEAD']);
  if (!mergeMain(copy)) return;
  const after = run(worktree, 'git', ['rev-parse', 'HEAD']);
  if (before === after) return;
  const changed = run(worktree, 'git', ['diff', '--name-only', before, after]);
  if (changed.split('\n').includes('package-lock.json')) run(worktree, 'npm', ['install']);
  run(worktree, 'npm', ['run', 'build:web']);
  process.kill(copy.pid, 'SIGUSR2');
  console.log(`COPY MERGED MAIN ${port} ${worktree}`);
  try {
    run(worktree, 'npm', ['run', 'typecheck']);
    run(worktree, 'npm', ['run', 'lint:check']);
    run(worktree, 'git', ['push', '--quiet']);
  } catch {
    console.log(`COPY MERGE NEEDS A FIX ${port}: the typecheck or lint failed, so it is not pushed`);
  }
}

for (const copy of readCopies()) {
  try {
    updateCopy(copy);
  } catch (error) {
    console.log(`COPY UPDATE FAILED ${copy.port}: ${String(error).split('\n')[0]}`);
  }
}
console.log('COPIES CHECKED');
