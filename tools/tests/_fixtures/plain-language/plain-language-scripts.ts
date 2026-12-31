import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { chmod, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import type { WritingProblem } from '../../../plain-language/plain-language.domain';
import { createEmptyFolder } from '../secret-scan-folders';

const ROOT = resolve(import.meta.dirname, '../../../..');

interface ClaudeSettings {
  hooks: { Stop: { hooks: { command: string }[] }[] };
}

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
    CLAUDE_PROJECT_DIR: ROOT,
    TMPDIR: folder,
  };
  return { env, folder };
}

export async function endTurn(
  { env }: AgentSession,
  message: string
): Promise<SpawnSyncReturns<string>> {
  const text = await readFile(resolve(ROOT, '.claude/settings.json'), 'utf8');
  const settings = JSON.parse(text) as ClaudeSettings;
  const command = settings.hooks.Stop[0]?.hooks[0]?.command ?? '';
  const input = JSON.stringify({ last_assistant_message: message });
  return spawnSync('sh', ['-c', command], { encoding: 'utf8', env, input });
}

export async function checkCommitMessage(
  { env, folder }: AgentSession,
  message: string
): Promise<SpawnSyncReturns<string>> {
  const path = join(folder, 'COMMIT_EDITMSG');
  const script = join(ROOT, 'tools/plain-language/run-commit-message-check.script.ts');
  await writeFile(path, message);
  return spawnSync('node', [script, path], { encoding: 'utf8', env });
}
