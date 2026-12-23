import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';

import { onTestFinished } from 'vitest';

import type { Harness } from '../../../harness/harness.domain';
import { listRunningPrograms } from '../../../harness/running-programs';

const KEEP_RUNNING = 'setInterval(() => {}, 1000)';
const START_CHILD = `
  require('node:child_process').spawn(process.execPath, ['-e', '${KEEP_RUNNING}'], { env: {} });
  ${KEEP_RUNNING};
`;
const START_MILLISECONDS = 500;

export async function useRealPrograms(harness: Harness): Promise<Harness> {
  const { scriptPath, logPath } = harness.check;
  await writeFile(scriptPath, `${KEEP_RUNNING};\n`);
  const check = { path: process.execPath, scriptPath, logPath };
  return { ...harness, check, ps: { path: 'ps', timeoutMilliseconds: 4000 } };
}

export async function startOrphanWithChild(tags: Record<string, string>): Promise<number> {
  const environment = { PATH: process.env.PATH, ...tags };
  const shell = spawn('sh', ['-c', '"$0" -e "$1" &', process.execPath, START_CHILD], {
    detached: true,
    env: environment,
    stdio: 'ignore',
  });
  const { pid: groupId = 0 } = shell;

  onTestFinished(() => stopGroup(groupId));
  await wait(START_MILLISECONDS);
  return groupId;
}

export async function listGroupMembers(harness: Harness, groupId: number): Promise<number[]> {
  const programs = await listRunningPrograms(harness);
  const members = programs.filter(program => program.groupId === groupId);
  return members.map(program => program.pid);
}

export async function listCheckPrograms(harness: Harness): Promise<number[]> {
  await wait(START_MILLISECONDS);
  const programs = await listRunningPrograms(harness);
  const checks = programs.filter(({ command }) => command.includes(harness.check.scriptPath));
  return checks.map(program => program.pid);
}

function stopGroup(groupId: number): void {
  try {
    process.kill(-groupId, 'SIGKILL');
  } catch (error) {
    const isGone = error instanceof Error && 'code' in error && error.code === 'ESRCH';

    if (!isGone) {
      throw error;
    }
  }
}
