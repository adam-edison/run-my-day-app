import { spawnSync } from 'node:child_process';

import type { ChildProcessClientInterface, ChildProcessCommand } from './child-process.domain';

export class ChildProcessClient implements ChildProcessClientInterface {
  run({ command, commandArgs, env = {}, input, timeoutMilliseconds }: ChildProcessCommand): string {
    const childEnv = { PATH: process.env.PATH, ...env };
    const { status, stdout, stderr, error } = spawnSync(command, commandArgs, {
      env: childEnv,
      input,
      timeout: timeoutMilliseconds,
      killSignal: 'SIGKILL',
      encoding: 'utf8',
      maxBuffer: Infinity,
    });

    if (error !== undefined) {
      throw error;
    }

    if (status !== 0) {
      throw new Error(`${command} stopped with exit code ${status}: ${stderr.trim()}`);
    }

    return stdout;
  }
}
