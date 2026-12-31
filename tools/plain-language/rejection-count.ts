import { readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { TextKind } from './plain-language.domain.ts';

export async function readRejections(kind: TextKind): Promise<number> {
  const count = await readFile(toPath(kind), 'utf8').catch(() => '0');
  return Number(count);
}

export async function saveRejections(kind: TextKind, count: number): Promise<void> {
  await (count === 0 ? rm(toPath(kind), { force: true }) : writeFile(toPath(kind), String(count)));
}

function toPath(kind: TextKind): string {
  const session = process.env.CLAUDE_CODE_SESSION_ID ?? 'no-session';
  return join(tmpdir(), `plain-language-${session}-${kind.replaceAll(' ', '-')}`);
}
