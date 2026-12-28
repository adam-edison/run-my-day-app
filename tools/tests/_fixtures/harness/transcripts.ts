import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import type { QuestionInList } from '../../../harness/hand-tests/hand-test.domain';
import type { Harness } from '../../../harness/harness.domain';
import { openPage, readPageList, sendToPage, startWithTicketBranch } from './hand-tests';
import { changeFakeSession, findFakeSession } from './harness';

const SESSION = '#38 Scan folders';

export type TranscriptLine = Record<string, unknown>;

export function writeByDeveloper(text: string): TranscriptLine {
  return {
    type: 'user',
    origin: { kind: 'human' },
    timestamp: new Date().toISOString(),
    message: { role: 'user', content: text },
  };
}

export function writeByStream(id: string, text: string): TranscriptLine {
  const content = [{ type: 'text', text }];
  return { type: 'assistant', message: { id, stop_reason: 'end_turn', content } };
}

export function writeSentFile(id: string, path: string, caption: string): TranscriptLine {
  const attachments = [{ file_uuid: id, path, isImage: true }];
  return { type: 'user', toolUseResult: { caption, attachments } };
}

export async function addToTranscript(harness: Harness, lines: TranscriptLine[]): Promise<void> {
  const { sessionId } = await findFakeSession(harness, SESSION);
  const folder = join(harness.transcriptsFolder, 'stream-1');
  await mkdir(folder, { recursive: true });
  const text = lines.map(line => `${JSON.stringify(line)}\n`).join('');
  await appendFile(join(folder, `${sessionId}.jsonl`), text);
}

export async function waitForDeveloper(harness: Harness, lines: TranscriptLine[]): Promise<void> {
  await addToTranscript(harness, lines);
  await changeFakeSession(harness, SESSION, { state: 'blocked', status: 'idle', startedAt: 0 });
}

export async function startWithQuestion(
  lines: TranscriptLine[]
): Promise<{ harness: Harness; address: string }> {
  const { harness } = await startWithTicketBranch();
  await waitForDeveloper(harness, lines);
  return { harness, address: await openPage(harness) };
}

export async function readQuestion(address: string): Promise<QuestionInList | undefined> {
  const { questions } = await readPageList(address);
  return questions[0];
}

export async function sendAnswer(
  address: string,
  questionId: string,
  text: string
): Promise<number> {
  const body = JSON.stringify({ questionId, text });
  const { status } = await sendToPage(address, '/api/questions/38/answer', {
    method: 'POST',
    body,
  });
  return status;
}
