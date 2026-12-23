import { spawn } from 'node:child_process';
import { closeSync, openSync } from 'node:fs';

import type { Harness } from './harness.domain';
import { buildUntaggedEnvironment } from './outside-program';
import { findCheckPrograms } from './running-program.domain';
import { listRunningPrograms, stopPrograms } from './running-programs';

export async function isCheckRunning(harness: Harness): Promise<boolean> {
  const pids = await listCheckPids(harness);
  return pids.length > 0;
}

export async function startCheckProgram(harness: Harness): Promise<void> {
  const isRunning = await isCheckRunning(harness);

  if (isRunning) {
    return;
  }

  const { path, scriptPath, logPath } = harness.check;
  const log = openSync(logPath, 'w');
  const environment = buildUntaggedEnvironment();
  const program = spawn(path, [scriptPath], {
    cwd: harness.repositoryFolder,
    detached: true,
    env: environment,
    stdio: ['ignore', log, log],
  });
  closeSync(log);
  program.unref();
}

export async function stopCheckProgram(harness: Harness): Promise<void> {
  const pids = await listCheckPids(harness);
  await stopPrograms(pids);
}

async function listCheckPids(harness: Harness): Promise<number[]> {
  const programs = await listRunningPrograms(harness);
  return findCheckPrograms(programs, harness.check.scriptPath);
}
