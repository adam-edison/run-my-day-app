import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { chmod, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import type { WritingProblem } from '../../../plain-language/plain-language.domain';
import { createEmptyFolder } from '../secret-scan-folders';

const ROOT = resolve(import.meta.dirname, '../../../..');

export interface AgentSession {
  env: NodeJS.ProcessEnv;
  folder: string;
}

export async function startAgentSession(
  problems: WritingProblem[] | 'no answer'
): Promise<AgentSession> {
  const folder = await createEmptyFolder();
  const claudePath = join(folder, 'claude');
  const answer = JSON.stringify({ structured_output: { problems } });
  const program = problems === 'no answer' ? 'exit 1' : `cat <<'ANSWER'\n${answer}\nANSWER`;
  await writeFile(claudePath, `#!/bin/sh\ncat > /dev/null\n${program}\n`);
  await chmod(claudePath, 0o755);
  const env = {
    ...process.env,
    CLAUDECODE: '1',
    CLAUDE_CODE_EXECPATH: claudePath,
    CLAUDE_CODE_SESSION_ID: 'test-session',
    TMPDIR: folder,
  };
  return { env, folder };
}

export function checkDraft(
  session: AgentSession,
  message: string
): Promise<SpawnSyncReturns<string>> {
  return runCheck(session, 'run-message-check.script.ts', message);
}

export function checkCommitMessage(
  session: AgentSession,
  message: string
): Promise<SpawnSyncReturns<string>> {
  return runCheck(session, 'run-commit-message-check.script.ts', message);
}

async function runCheck(
  { env, folder }: AgentSession,
  scriptName: string,
  text: string
): Promise<SpawnSyncReturns<string>> {
  const path = join(folder, 'text-to-check');
  await writeFile(path, text);
  const script = join(ROOT, 'tools/plain-language', scriptName);
  return spawnSync('node', [script, path], { encoding: 'utf8', env });
}
