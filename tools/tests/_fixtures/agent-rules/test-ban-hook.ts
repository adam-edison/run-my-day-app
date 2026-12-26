import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../../../..');

interface ClaudeSettings {
  hooks: { PreToolUse: { hooks: { command: string }[] }[] };
}

export async function runTestBanHook(command: string): Promise<SpawnSyncReturns<string>> {
  const text = await readFile(resolve(ROOT, '.claude/settings.json'), 'utf8');
  const settings = JSON.parse(text) as ClaudeSettings;
  const hookCommand = settings.hooks.PreToolUse[0]?.hooks[0]?.command ?? '';
  return spawnSync('sh', ['-c', hookCommand], {
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: ROOT },
    input: JSON.stringify({ cwd: ROOT, tool_name: 'Bash', tool_input: { command } }),
  });
}
