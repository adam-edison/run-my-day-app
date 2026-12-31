import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';
import { findFakeSession } from './harness';

export async function writeLastMessage(
  harness: Harness,
  { sessionName, writtenAt }: { sessionName: string; writtenAt: string }
): Promise<void> {
  const { sessionId } = await findFakeSession(harness, sessionName);
  const folder = join(harness.transcriptsFolder, 'stream-1');
  const content = [{ type: 'text', text: 'Please test #38.' }];
  const message = { id: 'last', stop_reason: 'end_turn', content };
  const line = JSON.stringify({ type: 'assistant', timestamp: writtenAt, message });
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, `${sessionId}.jsonl`), `${line}\n`);
}
