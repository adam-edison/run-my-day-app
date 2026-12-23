import { setTimeout as wait } from 'node:timers/promises';

import type { Harness } from './harness.domain';
import { runOutsideProgram } from './outside-program';
import type { RunningProgram } from './running-program.domain';

const LIST_ARGS = ['-axEww', '-o', 'pid=,ppid=,pgid=,command='];
const PROGRAM_LINE = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/;
const POLL_MILLISECONDS = 100;
const STOP_LIMIT_MILLISECONDS = 3000;

export async function listRunningPrograms(harness: Harness): Promise<RunningProgram[]> {
  const output = await runOutsideProgram(harness.ps, LIST_ARGS);
  const lines = output.split('\n');
  return lines.flatMap(toRunningProgram);
}

export async function stopPrograms(pids: number[]): Promise<void> {
  pids.forEach(pid => sendSignal(pid, 'SIGTERM'));
  const remaining = await waitForExit(pids, STOP_LIMIT_MILLISECONDS);
  remaining.forEach(pid => sendSignal(pid, 'SIGKILL'));
  await waitForExit(remaining, STOP_LIMIT_MILLISECONDS);
}

export async function waitForExit(pids: number[], limitMilliseconds: number): Promise<number[]> {
  const deadline = Date.now() + limitMilliseconds;
  let running = pids.filter(isRunning);

  while (running.length > 0 && Date.now() < deadline) {
    await wait(POLL_MILLISECONDS);
    running = running.filter(isRunning);
  }

  return running;
}

export function isRunning(pid: number): boolean {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
}

function sendSignal(pid: number, signal: NodeJS.Signals): void {
  if (isRunning(pid)) {
    process.kill(pid, signal);
  }
}

function toRunningProgram(line: string): RunningProgram[] {
  const [, pid, parentPid, groupId, command] = PROGRAM_LINE.exec(line) ?? [];

  if (command === undefined) {
    return [];
  }

  return [{ pid: Number(pid), parentPid: Number(parentPid), groupId: Number(groupId), command }];
}
