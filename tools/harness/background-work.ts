import { readConversation } from './claude-conversation';
import type { Harness } from './harness.domain';
import { stopTaggedPrograms } from './stop-streams';
import type { ClaudeSession } from './stream-session.domain';

const STOPPED_MESSAGE =
  'This message stopped your programs that still ran in the background. ' +
  'Start again only those that you still need.';
const LONGEST_WAIT_MILLISECONDS = 600_000;

export async function isSessionBusy(
  harness: Harness,
  { sessionId, isWorking, hasBackgroundWork }: ClaudeSession
): Promise<boolean> {
  if (isWorking || !hasBackgroundWork) {
    return isWorking;
  }

  const { messages } = await readConversation(harness, sessionId);
  const newest = messages.at(-1);
  return (
    newest === undefined || Date.now() - Date.parse(newest.writtenAt) < LONGEST_WAIT_MILLISECONDS
  );
}

export async function endBackgroundWork(
  harness: Harness,
  tag: string,
  message: string
): Promise<string> {
  await stopTaggedPrograms(harness, programTag => programTag === tag);
  return `${message}\n\n${STOPPED_MESSAGE}`;
}
