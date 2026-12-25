import { spawn } from 'node:child_process';
import { closeSync, openSync } from 'node:fs';

import type { BackgroundProgram, Harness } from './harness.domain';
import { buildUntaggedEnvironment } from './outside-program';
import { findScriptPrograms } from './running-program.domain';
import { listRunningPrograms, stopPrograms } from './running-programs';

export async function isBackgroundProgramRunning(
  harness: Harness,
  program: BackgroundProgram
): Promise<boolean> {
  const pids = await listPids(harness, program);
  return pids.length > 0;
}

export async function startBackgroundProgram(
  harness: Harness,
  program: BackgroundProgram,
  logChoice: 'newLog' | 'keepLog' = 'newLog'
): Promise<void> {
  if (await isBackgroundProgramRunning(harness, program)) {
    return;
  }

  const { path, scriptPath, logPath } = program;
  const log = openSync(logPath, logChoice === 'keepLog' ? 'a' : 'w');
  const environment = buildUntaggedEnvironment();
  const started = spawn(path, [scriptPath], {
    cwd: harness.repositoryFolder,
    detached: true,
    env: environment,
    stdio: ['ignore', log, log],
  });
  closeSync(log);
  started.unref();
}

export async function stopBackgroundProgram(
  harness: Harness,
  program: BackgroundProgram
): Promise<void> {
  const pids = await listPids(harness, program);
  await stopPrograms(pids);
}

async function listPids(harness: Harness, { scriptPath }: BackgroundProgram): Promise<number[]> {
  const programs = await listRunningPrograms(harness);
  return findScriptPrograms(programs, scriptPath);
}
