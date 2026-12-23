import { spawn } from 'node:child_process';
import { once } from 'node:events';

import type { Harness } from './harness.domain';
import { HarnessError, ProgramError, ProgramTimeoutError } from './harness.error';
import { runOutsideProgram } from './outside-program';
import { quoteForShell, quoteWords } from './shell-text.domain';
import { COMPUTER_NAMES, type Computer } from './stream-place.domain';

const SSH_CONNECTION_EXIT_CODE = 255;
const SSH_OPTIONS = [
  'BatchMode=yes',
  'ConnectTimeout=10',
  'ServerAliveInterval=5',
  'ServerAliveCountMax=3',
];

export interface ComputerWork {
  script: string;
  input?: string;
  output?: string;
  isQuick?: boolean;
}

export async function runOnComputer(
  harness: Harness,
  computer: Computer,
  work: ComputerWork
): Promise<string> {
  const { script, input, output, isQuick = false } = work;
  const command = quoteWords(buildCommand(harness, computer, script));
  const steps = [input, command, output].filter(step => step !== undefined);
  const pipeline = `set -o pipefail; ${steps.join(' | ')}`;

  try {
    const shell = isQuick ? harness.quickShell : harness.shell;
    return await runOutsideProgram(shell, ['-c', pipeline]);
  } catch (error) {
    throw toComputerError(error, computer);
  }
}

export async function showOnComputer(
  harness: Harness,
  computer: Computer,
  script: string
): Promise<void> {
  const [path = '', ...commandArgs] = buildCommand(harness, computer, script);
  const program = spawn(path, commandArgs, { stdio: ['ignore', 'inherit', 'inherit'] });
  await once(program, 'close');
}

function buildCommand(harness: Harness, computer: Computer, script: string): string[] {
  const programFolder = quoteForShell(harness.containers.programFolder);
  const fullScript = `set -euo pipefail\nexport PATH=${programFolder}:"$PATH"\n${script}`;

  if (computer === 'macBookPro') {
    return [harness.shell.path, '-c', fullScript];
  }

  const options = SSH_OPTIONS.flatMap(option => ['-o', option]);
  const remoteCommand = quoteWords(['bash', '-c', fullScript]);
  return [harness.containers.sshPath, ...options, harness.settings.macMini.sshAlias, remoteCommand];
}

function toComputerError(error: unknown, computer: Computer): unknown {
  const name = COMPUTER_NAMES[computer];

  if (error instanceof ProgramTimeoutError) {
    return new HarnessError(`The ${name} did not answer within ${error.seconds} seconds`);
  }

  if (!(error instanceof ProgramError)) {
    return error;
  }

  const isLost = computer === 'macMini' && error.exitCode === SSH_CONNECTION_EXIT_CODE;
  return isLost
    ? new HarnessError(`The ${name} cannot be reached over SSH: ${error.reason}`)
    : new HarnessError(`A command on the ${name} failed: ${error.reason}`);
}
