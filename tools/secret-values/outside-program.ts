import { execFile, type ExecFileOptionsWithBufferEncoding } from 'node:child_process';
import { promisify } from 'node:util';

import { CommitCheckError } from './commit-check.error';
import type { OutsideProgram, ProgramRun } from './secret-value-check.domain';

const MILLISECONDS_PER_SECOND = 1000;
const runFile = promisify(execFile);

export async function runOutsideProgram({
  program,
  programArgs,
  folder,
  environment,
}: ProgramRun): Promise<Buffer> {
  const timeLimit = { timeout: program.timeoutMilliseconds, killSignal: 'SIGKILL' as const };
  const output = { encoding: 'buffer' as const, maxBuffer: Infinity };
  const options = { cwd: folder, env: environment, ...timeLimit, ...output };

  return await attemptProgram(program, programArgs, options);
}

async function attemptProgram(
  program: OutsideProgram,
  programArgs: string[],
  options: ExecFileOptionsWithBufferEncoding
): Promise<Buffer> {
  try {
    const { stdout } = await runFile(program.path, programArgs, options);
    return stdout;
  } catch (error) {
    throw toProgramFailure(error, program);
  }
}

function toProgramFailure(error: unknown, program: OutsideProgram): CommitCheckError {
  const isTimeout = error instanceof Error && 'killed' in error && error.killed === true;

  if (!isTimeout) {
    return new CommitCheckError('the command failed');
  }

  const seconds = program.timeoutMilliseconds / MILLISECONDS_PER_SECOND;
  return new CommitCheckError(`the command did not answer within ${seconds} seconds`);
}
