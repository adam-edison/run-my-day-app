import { appendFile, copyFile, mkdir } from 'node:fs/promises';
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

export function writeByStream(
  id: string,
  text: string,
  timestamp = new Date().toISOString()
): TranscriptLine {
  const content = [{ type: 'text', text }];
  return { type: 'assistant', timestamp, message: { id, stop_reason: 'end_turn', content } };
}

export function writeRejection(reason: string): TranscriptLine[] {
  const feedback = { role: 'user', content: `Stop hook feedback:\n${reason}` };
  const attachment = { type: 'hook_blocking_error', hookName: 'Stop', hookEvent: 'Stop' };
  return [
    { type: 'user', isMeta: true, message: feedback },
    { type: 'attachment', attachment },
  ];
}

export function writeSentFile(id: string, path: string, caption: string): TranscriptLine {
  const attachments = [{ file_uuid: id, path, isImage: true }];
  return { type: 'user', toolUseResult: { caption, attachments } };
}

export async function addToTranscript(
  harness: Harness,
  lines: TranscriptLine[],
  sessionName = SESSION
): Promise<void> {
  const { sessionId } = await findFakeSession(harness, sessionName);
  const folder = join(harness.transcriptsFolder, 'stream-1');
  await mkdir(folder, { recursive: true });
  const text = lines.map(line => `${JSON.stringify(line)}\n`).join('');
  await appendFile(join(folder, `${sessionId}.jsonl`), text);
}

export async function waitForDeveloper(
  harness: Harness,
  lines: TranscriptLine[],
  sessionName = SESSION
): Promise<void> {
  await addToTranscript(harness, lines, sessionName);
  await changeFakeSession(harness, sessionName, { state: 'blocked', status: 'idle', startedAt: 0 });
}

export async function copyTranscript(
  harness: Harness,
  fromSessionId: string,
  toSessionId: string
): Promise<void> {
  const folder = join(harness.transcriptsFolder, 'stream-1');
  await copyFile(join(folder, `${fromSessionId}.jsonl`), join(folder, `${toSessionId}.jsonl`));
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
