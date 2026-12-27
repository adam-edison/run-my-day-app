import { findChatAddress, listClaudeSessions } from '../claude-sessions';
import type { PageHarness } from '../harness.domain';
import { describeHarnessError } from '../harness.error';
import { listHeldTickets, withProgressStore } from '../progress-store';
import { listStreamSessions } from '../session-store';
import type { ClaudeSession } from '../stream-session.domain';
import type { ListedHandTest, ResultsProgress, TestInList } from './hand-test.domain';
import { listHandTests } from './hand-test-store';
import { listStreamMessages } from './stream-messages';

type ResultsState = Pick<TestInList, 'progress' | 'chatAddress'>;

const UNKNOWN: ResultsState = { progress: undefined, chatAddress: undefined };

export async function listTestsWithProgress(harness: PageHarness): Promise<TestInList[]> {
  const tests = withProgressStore(harness.databasePath, listHandTests);
  const hasSubmitted = tests.some(test => !test.isWaiting);
  const sessions = hasSubmitted ? await readSessions(harness) : [];
  return Promise.all(
    tests.map(async test => ({ ...test, ...(await readState(harness, test, sessions)) }))
  );
}

async function readSessions(harness: PageHarness): Promise<ClaudeSession[]> {
  try {
    return await listClaudeSessions(harness);
  } catch (error) {
    describeHarnessError(error);
    return [];
  }
}

async function readState(
  harness: PageHarness,
  { ticketNumber, isWaiting, submission }: ListedHandTest,
  sessions: ClaudeSession[]
): Promise<ResultsState> {
  if (isWaiting || submission === undefined) {
    return UNKNOWN;
  }

  const { messages, held, savedSessions } = withProgressStore(harness.databasePath, database => ({
    messages: listStreamMessages(database, ticketNumber),
    held: listHeldTickets(database).find(ticket => ticket.ticketNumber === ticketNumber),
    savedSessions: listStreamSessions(database),
  }));
  const saved = savedSessions.find(({ stream }) => stream === held?.stream);
  const session = sessions.find(({ sessionId }) => sessionId === saved?.sessionId);
  const chatAddress =
    session?.pid === undefined ? undefined : await findChatAddress(harness, session.pid);
  return { progress: chooseProgress(session, messages.length > 0), chatAddress };
}

function chooseProgress(
  session: ClaudeSession | undefined,
  hasMessages: boolean
): ResultsProgress | undefined {
  if (hasMessages) {
    return session?.isWorking === true ? 'undeliveredWhileBusy' : 'undelivered';
  }

  if (session?.pid === undefined) {
    return undefined;
  }

  return session.isWorking ? 'working' : 'answered';
}
