import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

import { hasTestStart } from './test-ban.domain.ts';

const BLOCKED_EXIT_CODE = 2;
const TEST_SCRIPT = 'node_modules/.bin/tsx tools/harness/run-harness-test.script.ts';
const REASON = `Agents do not start tests themselves. Run this script from the root of the worktree instead:

${TEST_SCRIPT}

It runs the test files that this branch added or changed, and the ones that failed. Add file paths to run only some of them, or --failed to run only the ones that failed.
`;

interface ToolCall {
  cwd: string;
  tool_input: { command?: string };
}

const call = JSON.parse(readFileSync(0, 'utf8')) as ToolCall;

if (hasTestStart(call.tool_input.command ?? '', readScript)) {
  process.stderr.write(REASON);
  process.exitCode = BLOCKED_EXIT_CODE;
}

function readScript(path: string): string | undefined {
  const fullPath = resolve(call.cwd, path);
  return existsSync(fullPath) && statSync(fullPath).isFile()
    ? readFileSync(fullPath, 'utf8')
    : undefined;
}
