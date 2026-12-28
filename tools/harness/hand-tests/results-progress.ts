import { findChatAddress, listClaudeSessions } from '../claude-sessions';
import type { PageHarness } from '../harness.domain';
import { describeHarnessError } from '../harness.error';
import { listHeldTickets, withProgressStore } from '../progress-store';
import { listStreamSessions } from '../session-store';
import type { ClaudeSession } from '../stream-session.domain';
import type { ListedHandTest, PageList, ResultsProgress, TestInList } from './hand-test.domain';
import { listHandTests } from './hand-test-store';
import { listOpenPullRequests } from './open-pull-requests';
import { listStreamMessages } from './stream-messages';

type ResultsState = Pick<TestInList, 'progress' | 'chatAddress'>;

interface TicketStream {
  session: ClaudeSession | undefined;
  hasMessages: boolean;
}

export async function readPageList(harness: PageHarness): Promise<PageList> {
  const { handTests, openPulls } = withProgressStore(harness.databasePath, database => ({
    handTests: listHandTests(database),
    openPulls: listOpenPullRequests(database),
  }));
  const isEmpty = handTests.length === 0 && openPulls.length === 0;
  const sessions = isEmpty ? [] : await readSessions(harness);
  const tests = await Promise.all(
    handTests.map(async test => ({ ...test, ...(await readState(harness, test, sessions)) }))
  );
  const pullRequests = openPulls
    .filter(({ pull, wasSessionDone }) => {
      const { session, hasMessages } = findStream(harness, pull.ticketNumber, sessions);
      const isDone = session !== undefined && (session.isDone ?? wasSessionDone);
      return isDone && !hasMessages;
    })
    .map(({ pull }) => ({
      ...pull,
      test: tests.find(test => test.ticketNumber === pull.ticketNumber),
    }))
    .filter(({ test }) => test?.isWaiting !== true);
  const listedNumbers = pullRequests.map(({ ticketNumber }) => ticketNumber);
  return { pullRequests, tests: tests.filter(test => !listedNumbers.includes(test.ticketNumber)) };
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
  const stream = findStream(harness, ticketNumber, sessions);
  const { session } = stream;
  const chatAddress =
    session?.pid === undefined ? undefined : await findChatAddress(harness, session.pid);
  const hasResults = !isWaiting && submission !== undefined;
  const progress = hasResults ? chooseProgress(stream) : undefined;
  return { progress, chatAddress };
}

function findStream(
  harness: PageHarness,
  ticketNumber: number,
  sessions: ClaudeSession[]
): TicketStream {
  const { messages, held, savedSessions } = withProgressStore(harness.databasePath, database => ({
    messages: listStreamMessages(database, ticketNumber),
    held: listHeldTickets(database).find(ticket => ticket.ticketNumber === ticketNumber),
    savedSessions: listStreamSessions(database),
  }));
  const saved = savedSessions.find(({ stream }) => stream === held?.stream);
  const session = sessions.find(({ sessionId }) => sessionId === saved?.sessionId);
  return { session, hasMessages: messages.length > 0 };
}

function chooseProgress({ session, hasMessages }: TicketStream): ResultsProgress | undefined {
  if (hasMessages) {
    return session?.isWorking === true ? 'undeliveredWhileBusy' : 'undelivered';
  }

  if (session?.pid === undefined) {
    return undefined;
  }

  return session.isWorking ? 'working' : 'answered';
}
