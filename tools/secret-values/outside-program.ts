import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { CommitCheckError } from './commit-check.error';
import type { OutsideProgram, ProgramRun } from './secret-value-check.domain';

const MILLISECONDS_PER_SECOND = 1000;

export async function runOutsideProgram({
  program,
  programArgs,
  folder,
  environment,
}: ProgramRun): Promise<Buffer> {
  const runFile = promisify(execFile);
  const timeLimit = { timeout: program.timeoutMilliseconds, killSignal: 'SIGKILL' as const };
  const output = { encoding: 'buffer' as const, maxBuffer: Infinity };
  const options = { cwd: folder, env: environment, ...timeLimit, ...output };

  try {
    const { stdout } = await runFile(program.path, programArgs, options);
    return stdout;
  } catch (error) {
    const reason = formatFailure(error, program);
    throw new CommitCheckError(reason);
  }
}

function formatFailure(error: unknown, program: OutsideProgram): string {
  const isTimeout = error instanceof Error && 'killed' in error && error.killed === true;

  if (!isTimeout) {
    return 'the command failed';
  }

  const seconds = program.timeoutMilliseconds / MILLISECONDS_PER_SECOND;
  return `the command did not answer within ${seconds} seconds`;
}
