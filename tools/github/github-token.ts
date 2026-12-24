import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { GitHubError } from './github.error';

const TOKEN_TIMEOUT_MILLISECONDS = 30_000;
const runFile = promisify(execFile);

export async function readGhToken(ghPath: string): Promise<string> {
  const options = { timeout: TOKEN_TIMEOUT_MILLISECONDS, killSignal: 'SIGKILL' as const };

  try {
    const { stdout } = await runFile(ghPath, ['auth', 'token'], options);
    return stdout.trim();
  } catch (error) {
    const isMissing = error instanceof Error && 'code' in error && error.code === 'ENOENT';
    const problem = isMissing
      ? 'gh is not installed, or is not on the PATH'
      : 'gh is not signed in. Sign in with: gh auth login';
    throw new GitHubError(problem);
  }
}
