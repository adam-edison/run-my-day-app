import { glob, open, stat, type FileHandle } from 'node:fs/promises';
import { join } from 'node:path';

import type { Harness } from './harness.domain';

const FIRST_READ_LENGTH = 1_000_000;
const READ_GROWTH = 4;
const PROMPT_MARK = '"origin":{"kind":"human"';
const FINAL_MARKS = ['"stop_reason":"end_turn"', '"stop_reason":"stop_sequence"'];
const SUBAGENT_MARK = '"isSidechain":true';

export async function findLastMessageTime(
  harness: Pick<Harness, 'transcriptsFolder'>,
  sessionId: string
): Promise<string | undefined> {
  const path = await findTranscript(harness, sessionId);
  const newest = path === undefined ? undefined : await readNewestLine(path);
  return newest === undefined || newest.includes(PROMPT_MARK)
    ? undefined
    : (JSON.parse(newest) as { timestamp: string }).timestamp;
}

async function findTranscript(
  { transcriptsFolder }: Pick<Harness, 'transcriptsFolder'>,
  sessionId: string
): Promise<string | undefined> {
  const found: { path: string; changedAt: number }[] = [];

  for await (const name of glob(`*/${sessionId}.jsonl`, { cwd: transcriptsFolder })) {
    const path = join(transcriptsFolder, name);
    const { mtimeMs } = await stat(path);
    found.push({ path, changedAt: mtimeMs });
  }

  return found.sort((first, second) => second.changedAt - first.changedAt)[0]?.path;
}

async function readNewestLine(path: string): Promise<string | undefined> {
  const file = await open(path);

  try {
    const { size } = await file.stat();
    return await findNewestLine(file, size, FIRST_READ_LENGTH);
  } finally {
    await file.close();
  }
}

async function findNewestLine(
  file: FileHandle,
  size: number,
  length: number
): Promise<string | undefined> {
  const position = Math.max(size - length, 0);
  const { buffer, bytesRead } = await file.read({
    buffer: Buffer.alloc(size - position),
    position,
  });
  const lines = buffer.toString('utf8', 0, bytesRead).split('\n');
  const wholeLines = position === 0 ? lines : lines.slice(1);
  const newest = wholeLines.filter(isPromptOrMessage).at(-1);
  return newest !== undefined || position === 0
    ? newest
    : findNewestLine(file, size, length * READ_GROWTH);
}

function isPromptOrMessage(line: string): boolean {
  return (
    !line.includes(SUBAGENT_MARK) && [PROMPT_MARK, ...FINAL_MARKS].some(mark => line.includes(mark))
  );
}
