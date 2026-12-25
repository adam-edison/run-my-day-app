import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, open } from 'node:fs/promises';
import { dirname } from 'node:path';

export interface LoggedRun {
  path: string;
  programArgs: string[];
  folder: string;
  logPath: string;
  environment?: NodeJS.ProcessEnv | undefined;
}

export async function hasPassed(run: LoggedRun): Promise<boolean> {
  await mkdir(dirname(run.logPath), { recursive: true });
  const log = await open(run.logPath, 'w');

  try {
    const program = spawn(run.path, run.programArgs, {
      cwd: run.folder,
      env: run.environment ?? process.env,
      stdio: ['ignore', log.fd, log.fd],
    });
    const [exitCode] = (await once(program, 'close')) as [number | null];
    return exitCode === 0;
  } finally {
    await log.close();
  }
}
