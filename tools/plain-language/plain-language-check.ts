import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  describeProblems,
  readProblems,
  readWritingRules,
  VERDICT_SCHEMA,
  writeCheckInstructions,
  type TextKind,
} from './plain-language.domain.ts';
import { readRejections, saveRejections } from './rejection-count.ts';

const RULES_PATH = join(import.meta.dirname, '../../CLAUDE.md');
const MODEL = 'sonnet';
const TIMEOUT_MILLISECONDS = 60_000;
const MOST_REJECTIONS = 3;

export async function findWritingProblem(
  kind: TextKind,
  text: string
): Promise<string | undefined> {
  const isWrittenByAgent = process.env.CLAUDECODE === '1';

  if (!isWrittenByAgent || text.trim() === '') {
    return undefined;
  }

  try {
    const rules = readWritingRules(await readFile(RULES_PATH, 'utf8'));
    const output = await askClaude(writeCheckInstructions(rules, kind), text);
    const problems = readProblems(output);
    const rejections = await readRejections(kind);
    const isAccepted = problems.length === 0 || rejections === MOST_REJECTIONS;
    await saveRejections(kind, isAccepted ? 0 : rejections + 1);
    return isAccepted ? undefined : describeProblems(kind, problems);
  } catch (error) {
    process.stderr.write(`The plain language check did not run: ${(error as Error).message}\n`);
    return undefined;
  }
}

function askClaude(instructions: string, text: string): Promise<string> {
  const program = process.env.CLAUDE_CODE_EXECPATH ?? 'claude';
  const answerArgs = ['--output-format', 'json', '--json-schema', JSON.stringify(VERDICT_SCHEMA)];
  const plainArgs = ['--safe-mode', '--no-session-persistence', '--tools', ''];
  const modelArgs = ['--model', MODEL, '--effort', 'low', '--system-prompt', instructions];
  const claude = spawn(program, ['-p', ...plainArgs, ...modelArgs, ...answerArgs], {
    cwd: tmpdir(),
    stdio: ['pipe', 'pipe', 'ignore'],
    timeout: TIMEOUT_MILLISECONDS,
  });
  const chunks: Buffer[] = [];
  claude.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
  claude.stdin.on('error', () => {});
  claude.stdin.end(text);

  return new Promise((resolve, reject) => {
    claude.on('error', reject);
    claude.on('close', code => {
      if (code === 0) {
        resolve(Buffer.concat(chunks).toString('utf8'));
      } else {
        reject(new Error(`claude ended with ${code ?? 'a time limit'}`));
      }
    });
  });
}
