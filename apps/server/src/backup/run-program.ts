import { spawnSync } from 'node:child_process';

export interface Program {
  command: string;
  commandArgs: string[];
  env: NodeJS.ProcessEnv;
  input?: string;
}

export function runProgram({ command, commandArgs, env, input }: Program): string {
  const { status, stdout, stderr, error } = spawnSync(command, commandArgs, {
    env,
    input,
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
