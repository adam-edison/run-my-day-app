import { execFile } from 'node:child_process';
import { basename } from 'node:path';
import { promisify } from 'node:util';

import type { OutsideProgram } from './harness.domain';
import { HarnessError, ProgramError } from './harness.error';
import { HARNESS_FOLDER_VARIABLE, STREAM_TAG_VARIABLE } from './stream-session.domain';

const MILLISECONDS_PER_SECOND = 1000;
const GH_SIGNED_OUT_EXIT_CODE = 4;
const runFile = promisify(execFile);

export async function runOutsideProgram(
  program: OutsideProgram,
  programArgs: string[],
  folder?: string
): Promise<string> {
  const timeLimit = { timeout: program.timeoutMilliseconds, killSignal: 'SIGKILL' as const };
  const environment = buildUntaggedEnvironment();
  const options = { cwd: folder, env: environment, maxBuffer: Infinity, ...timeLimit };

  try {
    const { stdout } = await runFile(program.path, programArgs, options);
    return stdout;
  } catch (error) {
    throw toProgramError(error, program);
  }
}

export function buildUntaggedEnvironment(): NodeJS.ProcessEnv {
  const untagged = { [STREAM_TAG_VARIABLE]: undefined, [HARNESS_FOLDER_VARIABLE]: undefined };
  return { ...process.env, ...untagged };
}

function toProgramError(error: unknown, program: OutsideProgram): HarnessError {
  const name = basename(program.path);
  const isTimeout = error instanceof Error && 'killed' in error && error.killed === true;

  if (isTimeout) {
    const seconds = program.timeoutMilliseconds / MILLISECONDS_PER_SECOND;
    return new HarnessError(`${name} did not answer within ${seconds} seconds`);
  }

  const code = readErrorCode(error);

  if (code === 'ENOENT') {
    return new HarnessError(`${name} is not installed, or is not on the PATH`);
  }

  if (name === 'gh' && code === GH_SIGNED_OUT_EXIT_CODE) {
    return new HarnessError('gh is not signed in. Sign in with: gh auth login');
  }

  const reason = readLastErrorLine(error);
  const exitCode = typeof code === 'number' ? code : undefined;
  return new ProgramError(name, reason, exitCode);
}

function readErrorCode(error: unknown): unknown {
  return error instanceof Error && 'code' in error ? error.code : undefined;
}

function readLastErrorLine(error: unknown): string {
  const errorOutput = error instanceof Error && 'stderr' in error ? String(error.stderr) : '';
  const lines = errorOutput.trim().split('\n');
  const lastLine = lines.at(-1) ?? '';
  return lastLine === '' ? 'it gave no reason' : lastLine;
}
