import { listClaudeSessions } from '../claude-sessions';
import type { PageHarness } from '../harness.domain';
import { describeHarnessError } from '../harness.error';
import { listHeldTickets, withProgressStore } from '../progress-store';
import { listStreamSessions } from '../session-store';
import type { ClaudeSession } from '../stream-session.domain';
import type { ListedHandTest, ResultsProgress, TestInList } from './hand-test.domain';
import { listHandTests } from './hand-test-store';
import { listStreamMessages } from './stream-messages';

export async function listTestsWithProgress(harness: PageHarness): Promise<TestInList[]> {
  const tests = withProgressStore(harness.databasePath, listHandTests);
  const hasSubmitted = tests.some(test => !test.isWaiting);
  const sessions = hasSubmitted ? await readSessions(harness) : [];
  return tests.map(test => ({ ...test, progress: findProgress(harness, test, sessions) }));
}

async function readSessions(harness: PageHarness): Promise<ClaudeSession[]> {
  try {
    return await listClaudeSessions(harness);
  } catch (error) {
    describeHarnessError(error);
    return [];
  }
}

function findProgress(
  harness: PageHarness,
  { ticketNumber, isWaiting, submission }: ListedHandTest,
  sessions: ClaudeSession[]
): ResultsProgress | undefined {
  if (isWaiting || submission === undefined) {
    return undefined;
  }

  const { messages, held, savedSessions } = withProgressStore(harness.databasePath, database => ({
    messages: listStreamMessages(database, ticketNumber),
    held: listHeldTickets(database).find(ticket => ticket.ticketNumber === ticketNumber),
    savedSessions: listStreamSessions(database),
  }));
  const saved = savedSessions.find(({ stream }) => stream === held?.stream);
  const session = sessions.find(({ sessionId }) => sessionId === saved?.sessionId);

  if (messages.length > 0) {
    return session?.isWorking === true ? 'undeliveredWhileBusy' : 'undelivered';
  }

  if (session?.pid === undefined) {
    return undefined;
  }

  return session.isWorking ? 'working' : 'answered';
}
